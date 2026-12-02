import { useEffect, useMemo, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";
import { theme } from "@theme/theme";
import type { SalesVisit, SalesVisitTrailPoint } from "@types/domain";
import { visitMapLabel } from "@utils/visitGeoLinks";

function validPoint(lat?: number | null, lng?: number | null): { latitude: number; longitude: number } | null {
  if (lat == null || lng == null) return null;
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

function sameCoord(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
) {
  return a.latitude === b.latitude && a.longitude === b.longitude;
}

function trailCoords(trail?: SalesVisitTrailPoint[]) {
  return (trail ?? [])
    .map(p => validPoint(p.latitude, p.longitude))
    .filter((p): p is { latitude: number; longitude: number } => p != null);
}

export function MeetingVisitMap({
  visit,
  height = 220
}: {
  visit: Pick<
    SalesVisit,
    | "startLatitude"
    | "startLongitude"
    | "endLatitude"
    | "endLongitude"
    | "trail"
    | "startAddress"
    | "endAddress"
    | "partyName"
    | "client"
    | "lead"
  >;
  height?: number;
}) {
  const start = validPoint(visit.startLatitude, visit.startLongitude);
  const end = validPoint(visit.endLatitude, visit.endLongitude);
  const path = trailCoords(visit.trail);
  const clientName = visitMapLabel(visit) || "Meeting";
  const showEnd = Boolean(end && (!start || !sameCoord(start, end)));
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMapReady(true), 80);
    return () => clearTimeout(t);
  }, []);

  const region = useMemo(() => {
    const coords = [...path];
    if (start) coords.unshift(start);
    if (end) coords.push(end);
    const unique = coords.filter(
      (c, i, arr) => i === 0 || c.latitude !== arr[i - 1].latitude || c.longitude !== arr[i - 1].longitude
    );
    if (unique.length === 0) return null;
    const lats = unique.map(c => c.latitude);
    const lngs = unique.map(c => c.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = maxLat - minLat;
    const lngSpan = maxLng - minLng;
    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max(0.008, (Number.isFinite(latSpan) ? latSpan * 1.6 : 0) || 0.01),
      longitudeDelta: Math.max(0.008, (Number.isFinite(lngSpan) ? lngSpan * 1.6 : 0) || 0.01)
    };
  }, [
    start?.latitude,
    start?.longitude,
    end?.latitude,
    end?.longitude,
    path.length
  ]);

  if (!region) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>No map points yet for this visit.</Text>
      </View>
    );
  }

  if (!mapReady) {
    return <View style={[styles.mapHost, { height }]} />;
  }

  return (
    <View style={styles.block} collapsable={false}>
      <View style={[styles.mapHost, { height }]} collapsable={false}>
        <MapView
          style={styles.map}
          provider={PROVIDER_DEFAULT}
          initialRegion={region}
          pitchEnabled={false}
          rotateEnabled={false}
          toolbarEnabled={false}
          moveOnMarkerPress={false}
          zoomControlEnabled={Platform.OS === "android"}
        >
          {path.length > 1 ? (
            <Polyline coordinates={path} strokeColor={theme.colors.primary} strokeWidth={4} />
          ) : null}
          {start ? (
            <Marker
              coordinate={start}
              title={clientName}
              description={visit.startAddress || "Start meeting"}
              pinColor={theme.colors.primary}
            />
          ) : null}
          {showEnd && end ? (
            <Marker
              coordinate={end}
              title={clientName}
              description={visit.endAddress || "Complete meeting"}
              pinColor="#16A34A"
            />
          ) : null}
        </MapView>
      </View>
      <Text style={styles.caption} numberOfLines={1}>
        {clientName}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    width: "100%"
  },
  mapHost: {
    width: "100%",
    borderRadius: 12,
    backgroundColor: theme.colors.surface
  },
  map: {
    ...StyleSheet.absoluteFillObject
  },
  caption: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.text
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 13
  }
});
