import React, { useCallback, useState } from "react";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buildClockInPayload,
  buildClockOutPayload,
  checkGeofenceDistance,
  clockIn,
  clockOut,
  getAttendanceToday,
  getGeofenceSettings,
  isoToday,
  listMyAttendance,
  type GeofenceCheckResult
} from "@api/attendanceApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { getAttendanceClockInLocation } from "@hooks/useAttendanceLocation";
import { useAppToast } from "@hooks/useAppToast";
import { theme } from "@theme/theme";

export const AttendanceScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const toast = useAppToast();
  const [locating, setLocating] = useState(false);
  const [checkingLocation, setCheckingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [geofencePreview, setGeofencePreview] = useState<GeofenceCheckResult | null>(null);

  const { data: today, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["attendance-today"],
    queryFn: getAttendanceToday
  });

  const { data: geofence } = useQuery({
    queryKey: ["attendance-geofence"],
    queryFn: getGeofenceSettings
  });

  const { data: days = [], refetch: refetchHistory } = useQuery({
    queryKey: ["attendance-history"],
    queryFn: () => listMyAttendance()
  });

  const inMutation = useMutationFeedback({
    mutationFn: clockIn,
    errorMessage: "Could not clock in",
    onSuccess: () => {
      setLocationError(null);
      toast.success("Clocked in");
      void queryClient.invalidateQueries({ queryKey: ["attendance-today"] });
      void queryClient.invalidateQueries({ queryKey: ["attendance-history"] });
    }
  });

  const outMutation = useMutationFeedback({
    mutationFn: clockOut,
    successMessage: "Clocked out",
    errorMessage: "Could not clock out",
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["attendance-today"] });
      void queryClient.invalidateQueries({ queryKey: ["attendance-history"] });
    }
  });

  const dateBucket = today?.dateBucket ?? isoToday();
  const isClockedIn = today?.clockedIn === true;
  const geofenceEnabled = geofence?.enabled === true;

  const runLocationCheck = useCallback(async () => {
    if (!geofenceEnabled || geofence?.configured === false) {
      setGeofencePreview(null);
      return;
    }

    if (geofence == null) {
      setLocationError("Office settings are still loading. Pull to refresh and try again.");
      return;
    }

    setCheckingLocation(true);
    setLocationError(null);
    const location = await getAttendanceClockInLocation();
    setCheckingLocation(false);

    if (!location.ok) {
      setLocationError(location.message);
      setGeofencePreview(null);
      return;
    }

    try {
      const result = await checkGeofenceDistance(geofence, {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy
      });
      setGeofencePreview(result);
    } catch (err) {
      setGeofencePreview(null);
      setLocationError(
        err instanceof Error && err.message ? err.message : "Could not check distance to office."
      );
    }
  }, [geofence, geofence?.configured, geofenceEnabled]);

  useFocusEffect(
    useCallback(() => {
      if (geofenceEnabled && geofence?.configured !== false && !isClockedIn) {
        void runLocationCheck();
      }
    }, [geofence?.configured, geofenceEnabled, isClockedIn, runLocationCheck])
  );

  const handleClockIn = useCallback(async () => {
    setLocationError(null);

    if (geofenceEnabled) {
      if (geofencePreview && geofencePreview.allowed === false) {
        const dist = geofencePreview.distanceMeters ?? 0;
        const name = geofencePreview.officeName || geofence?.officeName || "the office";
        const radius = geofencePreview.radiusMeters ?? geofence?.radiusMeters ?? 100;
        toast.error(`You must be within ${radius}m of ${name}. You are approximately ${Math.round(dist)}m away.`);
        return;
      }

      setLocating(true);
      const location = await getAttendanceClockInLocation();
      setLocating(false);

      if (!location.ok) {
        setLocationError(location.message);
        toast.error(location.message);
        return;
      }

      inMutation.mutate(buildClockInPayload(dateBucket, location));
      return;
    }

    inMutation.mutate(buildClockInPayload(dateBucket));
  }, [dateBucket, geofence, geofenceEnabled, geofencePreview, inMutation, toast]);

  const handleClockOut = useCallback(() => {
    outMutation.mutate(buildClockOutPayload(dateBucket));
  }, [dateBucket, outMutation]);

  const handleRefresh = useCallback(() => {
    void refetch();
    void refetchHistory();
    void queryClient.invalidateQueries({ queryKey: ["attendance-geofence"] });
    void runLocationCheck();
  }, [queryClient, refetch, refetchHistory, runLocationCheck]);

  if (isLoading) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const geofenceHint =
    geofenceEnabled && geofence
      ? `Clock-in requires you to be within ${geofence.radiusMeters}m of ${geofence.officeName}.`
      : null;

  const officeNotConfigured =
    geofenceEnabled && geofence && geofence.configured === false
      ? "Office location is not configured yet. Contact an admin."
      : null;

  const previewDistance = geofencePreview?.distanceMeters;
  const previewRadius = geofencePreview?.radiusMeters ?? geofence?.radiusMeters ?? 100;
  const previewOffice = geofencePreview?.officeName ?? geofence?.officeName ?? "Office";
  const previewAllowed = geofencePreview?.allowed === true;

  return (
    <ScreenLayout>
      <ScreenScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} />
        }
      >
        <ScreenHeader title="Attendance" subtitle="Clock in and out" icon="finger-print-outline" />

        {geofenceHint ? (
          <View style={styles.hintBox}>
            <Text style={styles.hintText}>{geofenceHint}</Text>
          </View>
        ) : null}

        {officeNotConfigured ? (
          <View style={styles.warnBox}>
            <Text style={styles.warnText}>{officeNotConfigured}</Text>
          </View>
        ) : null}

        {geofenceEnabled && geofence?.configured !== false && geofencePreview && previewDistance != null ? (
          <View style={[styles.distanceBox, previewAllowed ? styles.distanceOk : styles.distanceBad]}>
            <Text style={[styles.distanceText, previewAllowed ? styles.distanceTextOk : styles.distanceTextBad]}>
              {previewAllowed
                ? `You are ~${Math.round(previewDistance)}m from ${previewOffice} (within ${previewRadius}m).`
                : `You are ~${Math.round(previewDistance)}m from ${previewOffice} (must be within ${previewRadius}m).`}
            </Text>
          </View>
        ) : null}

        {locationError ? (
          <View style={styles.warnBox}>
            <Text style={styles.warnText}>{locationError}</Text>
          </View>
        ) : null}

        <AppCard style={styles.card}>
          {today?.clockInAt ? (
            <Text style={styles.statusText}>
              Clocked in at {new Date(today.clockInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              {today.workedMinutes != null ? ` · ${today.workedMinutes} min today` : null}
            </Text>
          ) : null}

          {geofenceEnabled && geofence?.configured !== false && !isClockedIn ? (
            <AppButton
              label={checkingLocation ? "Checking location…" : "Check location"}
              onPress={() => void runLocationCheck()}
              loading={checkingLocation}
              disabled={checkingLocation || locating || inMutation.isPending}
            />
          ) : null}

          <AppButton
            label={locating ? "Getting location…" : "Clock in"}
            onPress={() => void handleClockIn()}
            loading={inMutation.isPending || locating}
            disabled={
              isClockedIn ||
              locating ||
              inMutation.isPending ||
              Boolean(officeNotConfigured) ||
              (geofenceEnabled && geofencePreview?.allowed === false)
            }
          />
          <AppButton
            label="Clock out"
            onPress={handleClockOut}
            loading={outMutation.isPending}
            disabled={!isClockedIn || outMutation.isPending}
          />
        </AppCard>

        {days.map(day => (
          <SimpleListRow
            key={day.date}
            title={day.date}
            subtitle={`In ${day.clockInAt ?? "—"} · Out ${day.clockOutAt ?? "—"}`}
            meta={
              day.workedMinutes != null
                ? `${day.workedMinutes} min`
                : day.totalMinutes != null
                  ? `${day.totalMinutes} min`
                  : undefined
            }
          />
        ))}
      </ScreenScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: { padding: theme.spacing(3) },
  card: { gap: theme.spacing(2), marginBottom: theme.spacing(3) },
  hintBox: {
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2),
    borderRadius: 8,
    backgroundColor: theme.colors.primaryLight
  },
  hintText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20
  },
  distanceBox: {
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2),
    borderRadius: 8,
    borderWidth: 1
  },
  distanceOk: {
    backgroundColor: "#ECFDF5",
    borderColor: "#86EFAC"
  },
  distanceBad: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA"
  },
  distanceText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600"
  },
  distanceTextOk: {
    color: "#166534"
  },
  distanceTextBad: {
    color: "#991B1B"
  },
  warnBox: {
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2),
    borderRadius: 8,
    backgroundColor: "#FEF3C7"
  },
  warnText: {
    color: "#92400E",
    fontSize: 14,
    lineHeight: 20
  },
  statusText: {
    color: theme.colors.textSecondary,
    fontSize: 14
  }
});
