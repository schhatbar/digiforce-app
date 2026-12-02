import React, { useEffect, useMemo, useState } from "react";
import {
  Image,
  Linking,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View
} from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { downloadFollowUpAttachment, getSalesVisit } from "@api/salesApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { EmptyState } from "@components/ui/EmptyState";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { MeetingVisitMap } from "@components/sales/MeetingVisitMap";
import { SalesVisitStatusChip } from "@components/sales/SalesVisitStatusChip";
import { formatLeadDateTime } from "@config/salesSpanco";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";
import {
  buildMapsDirectionsUrl,
  buildMapsViewUrl,
  formatLatLng,
  resolveVisitMeetingPoint
} from "@utils/visitGeoLinks";
import { useAppToast } from "@hooks/useAppToast";

function isImageAttachment(att: { mimeType?: string; fileName?: string }) {
  const mime = String(att.mimeType || "").toLowerCase();
  if (mime.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|heic|heif)$/i.test(String(att.fileName || ""));
}

export const SalesVisitDetailScreen: React.FC = () => {
  const toast = useAppToast();
  const { visitId } = useRoute<RouteProp<RootStackParamList, "SalesVisitDetail">>().params;
  const { data: visit, isLoading, isError } = useQuery({
    queryKey: ["sales-visit", visitId],
    queryFn: () => getSalesVisit(visitId),
    enabled: Boolean(visitId)
  });

  const point = useMemo(() => resolveVisitMeetingPoint(visit), [visit]);
  const latLng = formatLatLng(point);
  const imageAtts = useMemo(
    () => (visit?.attachments || []).filter(isImageAttachment),
    [visit?.attachments]
  );
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!visitId || !imageAtts.length) {
      setImageUrls({});
      return;
    }
    let cancelled = false;
    void (async () => {
      const next: Record<string, string> = {};
      await Promise.all(
        imageAtts.map(async att => {
          try {
            const res = await downloadFollowUpAttachment(visitId, att.id);
            if (res?.url) next[att.id] = res.url;
          } catch {
            /* skip */
          }
        })
      );
      if (!cancelled) setImageUrls(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [visitId, imageAtts.map(a => a.id).join(",")]);

  const copyOrShare = async () => {
    if (!point || !visit) {
      toast.error("No meeting coordinates yet.");
      return;
    }
    const mapsView = buildMapsViewUrl(point);
    const text = [visit.partyName || "Meeting location", latLng, visit.startAddress || "", mapsView]
      .filter(Boolean)
      .join("\n");
    try {
      await Share.share({ message: text, url: mapsView, title: visit.partyName || "Meeting location" });
    } catch {
      toast.error("Could not share location");
    }
  };

  const openMaps = async () => {
    const url = buildMapsViewUrl(point);
    if (!url) {
      toast.error("No meeting coordinates yet.");
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      toast.error("Could not open Maps.");
    }
  };

  const openDirections = async () => {
    const url = buildMapsDirectionsUrl(point);
    if (!url) {
      toast.error("No meeting coordinates yet.");
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      toast.error("Could not open directions.");
    }
  };

  return (
    <ScreenLayout>
      <ScreenHeader title={visit?.partyName || "Visit"} subtitle="Meeting location history" icon="navigate-outline" />
      {isLoading && !visit ? <LoadingSpinner /> : null}
      {isError && !visit ? <EmptyState title="Could not load visit" message="Try again." /> : null}
      {visit ? (
        <ScreenScrollView contentContainerStyle={styles.content} removeClippedSubviews={false}>
          <AppCard>
            <View style={styles.row}>
              <Text style={styles.title}>{visit.partyName || "Meeting"}</Text>
              <SalesVisitStatusChip status={visit.visitStatus} />
            </View>
            {visit.assignedTo?.name ? (
              <LabelValueRow label="Salesperson" value={visit.assignedTo.name} />
            ) : null}
            {visit.meetingStartedAt ? (
              <LabelValueRow label="Started" value={formatLeadDateTime(visit.meetingStartedAt)} />
            ) : null}
            {visit.meetingCompletedAt ? (
              <LabelValueRow
                label="Completed"
                value={formatLeadDateTime(visit.meetingCompletedAt)}
              />
            ) : null}
            {visit.durationMinutes != null ? (
              <LabelValueRow label="Duration" value={`${visit.durationMinutes} min`} />
            ) : null}
            {visit.startAddress ? (
              <LabelValueRow label="Start" value={visit.startAddress} />
            ) : null}
            {visit.endAddress ? <LabelValueRow label="End" value={visit.endAddress} /> : null}
            {visit.endDistanceMeters != null ? (
              <LabelValueRow
                label="From start pin"
                value={`${Math.round(visit.endDistanceMeters)}m`}
              />
            ) : null}
            {visit.startDistanceFromOfficeMeters != null ? (
              <LabelValueRow
                label="From office at start"
                value={`${Math.round(visit.startDistanceFromOfficeMeters)}m`}
              />
            ) : null}
            {visit.trailPointCount != null ? (
              <LabelValueRow label="Travel points" value={String(visit.trailPointCount)} />
            ) : null}
            {latLng ? <LabelValueRow label="Coordinates" value={latLng} isLast /> : null}
          </AppCard>

          {imageAtts.length ? (
            <AppCard>
              <Text style={styles.sectionTitle}>Uploaded photos</Text>
              <View style={styles.photoRow}>
                {imageAtts.map(att => (
                  <Pressable
                    key={att.id}
                    onPress={() => {
                      const url = imageUrls[att.id];
                      if (url) void Linking.openURL(url);
                    }}
                    style={styles.photoCard}
                  >
                    {imageUrls[att.id] ? (
                      <Image source={{ uri: imageUrls[att.id] }} style={styles.photo} />
                    ) : (
                      <View style={[styles.photo, styles.photoPlaceholder]}>
                        <Text style={styles.meta}>…</Text>
                      </View>
                    )}
                    <Text style={styles.photoLabel} numberOfLines={1}>
                      {att.kind === "client_selfie" ? "Client selfie" : att.fileName}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </AppCard>
          ) : null}

          <View style={styles.mapWrap}>
            <MeetingVisitMap visit={visit} height={280} />
          </View>

          {point ? (
            <View style={styles.actions}>
              <AppButton label="Share lat, long" variant="outline" onPress={() => void copyOrShare()} />
              <AppButton label="Open in Maps" variant="outline" onPress={() => void openMaps()} />
              <AppButton label="Get directions" onPress={() => void openDirections()} />
            </View>
          ) : null}
        </ScreenScrollView>
      ) : null}
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3),
    paddingBottom: theme.spacing(8),
    gap: theme.spacing(3)
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text
  },
  meta: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 4
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  photoRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2)
  },
  photoCard: {
    width: 104
  },
  photo: {
    width: 104,
    height: 104,
    borderRadius: 12,
    backgroundColor: theme.colors.surface
  },
  photoPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  photoLabel: {
    marginTop: 4,
    fontSize: 11,
    color: theme.colors.textSecondary
  },
  mapWrap: {
    width: "100%"
  },
  actions: {
    gap: theme.spacing(2)
  }
});
