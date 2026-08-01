import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buildBreakPayload,
  buildClockInPayload,
  buildClockOutPayload,
  checkGeofenceDistance,
  clockIn,
  clockOut,
  endBreak,
  getAttendanceToday,
  getGeofenceSettings,
  isoToday,
  listMyAttendance,
  startBreak,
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

type PunchLocation = {
  latitude: number;
  longitude: number;
  accuracy: number;
  capturedAt: string;
};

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

  const invalidateAttendance = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["attendance-today"] });
    void queryClient.invalidateQueries({ queryKey: ["attendance-history"] });
  }, [queryClient]);

  const inMutation = useMutationFeedback({
    mutationFn: clockIn,
    errorMessage: "Could not clock in",
    onSuccess: () => {
      setLocationError(null);
      toast.success("Clocked in");
      invalidateAttendance();
    }
  });

  const outMutation = useMutationFeedback({
    mutationFn: clockOut,
    successMessage: "Clocked out",
    errorMessage: "Could not clock out",
    onSuccess: invalidateAttendance
  });

  const startBreakMutation = useMutationFeedback({
    mutationFn: startBreak,
    successMessage: "Break started",
    errorMessage: "Could not start break",
    onSuccess: invalidateAttendance
  });

  const endBreakMutation = useMutationFeedback({
    mutationFn: endBreak,
    successMessage: "Break ended",
    errorMessage: "Could not end break",
    onSuccess: invalidateAttendance
  });

  const dateBucket = today?.dateBucket ?? isoToday();
  const isClockedIn = today?.clockedIn === true;
  const onBreak = today?.onBreak === true;
  const isWorking = isClockedIn && !onBreak;
  const geofenceEnabled = geofence?.enabled === true;
  const actionPending =
    inMutation.isPending ||
    outMutation.isPending ||
    startBreakMutation.isPending ||
    endBreakMutation.isPending ||
    locating ||
    checkingLocation;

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
      const result = await checkGeofenceDistance(
        {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy
        },
        geofence
      );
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
      if (geofenceEnabled && geofence?.configured !== false) {
        void runLocationCheck();
      }
    }, [geofence?.configured, geofenceEnabled, isClockedIn, onBreak, runLocationCheck])
  );

  const resolvePunchLocation = useCallback(async (): Promise<PunchLocation | null> => {
    setLocationError(null);

    if (!geofenceEnabled) {
      return null;
    }

    if (officeNotConfiguredMessage(geofence)) {
      const message = officeNotConfiguredMessage(geofence)!;
      setLocationError(message);
      toast.error(message);
      return null;
    }

    setLocating(true);
    try {
      const location = await getAttendanceClockInLocation();
      if (!location.ok) {
        setLocationError(location.message);
        toast.error(location.message);
        return null;
      }

      const check = await checkGeofenceDistance(
        {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy
        },
        geofence
      );
      setGeofencePreview(check);

      if (!check.allowed) {
        const dist = check.distanceMeters ?? 0;
        const name = check.officeName || geofence?.officeName || "the office";
        const radius = check.radiusMeters ?? geofence?.radiusMeters ?? 100;
        const accuracyNote =
          check.accuracy != null && check.accuracy > 0
            ? ` (GPS accuracy ±${Math.round(check.accuracy)}m)`
            : "";
        const message = `You must be within ${radius}m of ${name}. You are approximately ${Math.round(dist)}m away${accuracyNote}.`;
        setLocationError(message);
        toast.error(message);
        return null;
      }

      return {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        capturedAt: location.capturedAt
      };
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Could not verify your distance to the office.";
      setLocationError(message);
      toast.error(message);
      return null;
    } finally {
      setLocating(false);
    }
  }, [geofence, geofenceEnabled, toast]);

  const handleClockIn = useCallback(async () => {
    if (geofenceEnabled) {
      const location = await resolvePunchLocation();
      if (!location) return;
      inMutation.mutate(buildClockInPayload(dateBucket, location));
      return;
    }
    inMutation.mutate(buildClockInPayload(dateBucket));
  }, [dateBucket, geofenceEnabled, inMutation, resolvePunchLocation]);

  const handleClockOut = useCallback(async () => {
    if (geofenceEnabled) {
      const location = await resolvePunchLocation();
      if (!location) return;
      outMutation.mutate(buildClockOutPayload(dateBucket, location));
      return;
    }
    outMutation.mutate(buildClockOutPayload(dateBucket));
  }, [dateBucket, geofenceEnabled, outMutation, resolvePunchLocation]);

  const handleStartBreak = useCallback(async () => {
    if (geofenceEnabled) {
      const location = await resolvePunchLocation();
      if (!location) return;
      startBreakMutation.mutate(buildBreakPayload(dateBucket, location));
      return;
    }
    startBreakMutation.mutate(buildBreakPayload(dateBucket));
  }, [dateBucket, geofenceEnabled, resolvePunchLocation, startBreakMutation]);

  const handleEndBreak = useCallback(async () => {
    if (geofenceEnabled) {
      const location = await resolvePunchLocation();
      if (!location) return;
      endBreakMutation.mutate(buildBreakPayload(dateBucket, location));
      return;
    }
    endBreakMutation.mutate(buildBreakPayload(dateBucket));
  }, [dateBucket, endBreakMutation, geofenceEnabled, resolvePunchLocation]);

  const handleRefresh = useCallback(() => {
    void refetch();
    void refetchHistory();
    void queryClient.invalidateQueries({ queryKey: ["attendance-geofence"] });
    void runLocationCheck();
  }, [queryClient, refetch, refetchHistory, runLocationCheck]);

  const geofenceHint = useMemo(() => {
    if (!geofenceEnabled || !geofence) return null;
    const officeLabel = geofence.officeName || "your office";
    const assignmentNote =
      geofence.source === "branch"
        ? " (your assigned office)"
        : " (global office — no branch assigned to your account)";
    return `Clock-in, breaks, and clock-out require you to be within ${geofence.radiusMeters}m of ${officeLabel}${assignmentNote}.`;
  }, [geofence, geofenceEnabled]);

  const officeNotConfigured = useMemo(() => officeNotConfiguredMessage(geofence, geofenceEnabled), [
    geofence,
    geofenceEnabled
  ]);

  const previewDistance = geofencePreview?.distanceMeters;
  const previewAccuracy = geofencePreview?.accuracy;
  const previewRadius = geofencePreview?.radiusMeters ?? geofence?.radiusMeters ?? 100;
  const previewOffice = geofencePreview?.officeName ?? geofence?.officeName ?? "Office";
  const previewAllowed = geofencePreview?.allowed === true;

  const distanceMessage = useMemo(() => {
    if (previewDistance == null) return null;
    const rounded = Math.round(previewDistance);
    const accuracySuffix =
      previewAccuracy != null && previewAccuracy > 0
        ? ` (GPS ±${Math.round(previewAccuracy)}m)`
        : "";
    if (previewAllowed) {
      return `You are ~${rounded}m from ${previewOffice}${accuracySuffix} — within ${previewRadius}m.`;
    }
    return `You are ~${rounded}m from ${previewOffice}${accuracySuffix} — must be within ${previewRadius}m.`;
  }, [previewAccuracy, previewAllowed, previewDistance, previewOffice, previewRadius]);

  const statusText = useMemo(() => {
    if (!today?.clockInAt) return null;
    const inTime = new Date(today.clockInAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
    const parts = [`Clocked in at ${inTime}`];
    if (onBreak) parts.push("On break");
    if (today.workedMinutes != null) parts.push(`${today.workedMinutes} min worked`);
    if (today.breakMinutes != null && today.breakMinutes > 0) {
      parts.push(`${today.breakMinutes} min break`);
    }
    return parts.join(" · ");
  }, [onBreak, today?.breakMinutes, today?.clockInAt, today?.workedMinutes]);

  if (isLoading) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout>
      <ScreenScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} />
        }
      >
        <ScreenHeader title="Attendance" subtitle="Clock in, breaks, and clock out" icon="finger-print-outline" />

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

        {geofenceEnabled && geofence?.configured !== false && geofencePreview && distanceMessage ? (
          <View style={[styles.distanceBox, previewAllowed ? styles.distanceOk : styles.distanceBad]}>
            <Text style={[styles.distanceText, previewAllowed ? styles.distanceTextOk : styles.distanceTextBad]}>
              {distanceMessage}
            </Text>
          </View>
        ) : null}

        {locationError ? (
          <View style={styles.warnBox}>
            <Text style={styles.warnText}>{locationError}</Text>
          </View>
        ) : null}

        <AppCard style={styles.card}>
          {statusText ? <Text style={styles.statusText}>{statusText}</Text> : null}

          {geofenceEnabled && geofence?.configured !== false ? (
            <AppButton
              label={checkingLocation ? "Checking location…" : "Check location"}
              onPress={() => void runLocationCheck()}
              loading={checkingLocation}
              disabled={actionPending}
            />
          ) : null}

          {!isClockedIn ? (
            <AppButton
              label={locating ? "Getting location…" : "Clock in"}
              onPress={() => void handleClockIn()}
              loading={inMutation.isPending || locating}
              disabled={
                locating ||
                checkingLocation ||
                inMutation.isPending ||
                Boolean(officeNotConfigured)
              }
            />
          ) : onBreak ? (
            <AppButton
              label={locating ? "Getting location…" : "End break"}
              onPress={() => void handleEndBreak()}
              loading={endBreakMutation.isPending || locating}
              disabled={actionPending || Boolean(officeNotConfigured)}
            />
          ) : (
            <>
              <AppButton
                label={locating ? "Getting location…" : "Start break"}
                onPress={() => void handleStartBreak()}
                loading={startBreakMutation.isPending || locating}
                disabled={!isWorking || actionPending || Boolean(officeNotConfigured)}
              />
              <AppButton
                label={locating ? "Getting location…" : "Clock out"}
                onPress={() => void handleClockOut()}
                loading={outMutation.isPending || locating}
                disabled={!isWorking || actionPending || Boolean(officeNotConfigured)}
              />
            </>
          )}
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

function officeNotConfiguredMessage(
  geofence: { configured?: boolean; source?: string; officeName?: string } | null | undefined,
  geofenceEnabled = true
): string | null {
  if (!geofenceEnabled || !geofence || geofence.configured !== false) return null;
  if (geofence.source === "branch") {
    return `Your assigned office (${geofence.officeName}) is missing GPS coordinates. Ask an admin to update the branch under Master data → Branches.`;
  }
  return "Office location is not configured yet. Contact an admin.";
}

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
