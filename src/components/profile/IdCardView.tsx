import React from "react";
import { Image, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppToast } from "@hooks/useAppToast";
import type { EmployeeCardPayload } from "@api/hrCardsApi";
import {
  CARD_BRAND,
  addYears,
  displayCardCompanyName,
  displayCompanyPhone,
  displayWebsite,
  formatCardDate,
  isPresentCardValue,
  qrImageUrl
} from "./cardTheme";

interface IdCardViewProps {
  card: EmployeeCardPayload;
  photoUrl?: string | null;
}

function DetailRow({
  icon,
  label,
  value
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string | null;
}) {
  if (!isPresentCardValue(value)) return null;
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Ionicons name={icon} size={12} color="#FFFFFF" />
      </View>
      <View style={styles.detailText}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue} numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function initials(name?: string | null): string {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return (parts[0] || "?").slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const IdCardView: React.FC<IdCardViewProps> = ({ card, photoUrl }) => {
  const toast = useAppToast();
  const shareUrl = String(card.shareUrl || "").trim();
  const photo = photoUrl || card.photoUrl;
  const website = displayWebsite(card.website);
  const companyPhone = displayCompanyPhone(card.companyPhone);
  const company = displayCardCompanyName(card.companyName);
  const issue = formatCardDate(card.joiningDate);
  const validUntil = formatCardDate(addYears(card.joiningDate, 4));
  const qr = qrImageUrl(shareUrl);

  const share = async () => {
    if (!shareUrl) {
      toast.error("Share link is not ready yet.");
      return;
    }
    try {
      await Share.share({
        message: `${card.fullName} — Digitological ID card\n${shareUrl}`,
        title: `${card.fullName} ID card`
      });
    } catch {
      toast.error("Could not open share sheet.");
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={styles.faceLabel}>Front</Text>
          <View style={styles.card}>
            {card.companyLogoUrl ? (
              <Image source={{ uri: card.companyLogoUrl }} style={styles.logo} resizeMode="contain" />
            ) : (
              <Text style={styles.company}>{company}</Text>
            )}
            <View style={styles.photoBand}>
              <View style={styles.photoLine} />
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photo} />
              ) : (
                <View style={styles.photoFallback}>
                  <Text style={styles.photoInitials}>{initials(card.fullName)}</Text>
                </View>
              )}
            </View>
            <Text style={styles.name} numberOfLines={2}>
              {(card.fullName || "—").toUpperCase()}
            </Text>
            {isPresentCardValue(card.designation) ? <Text style={styles.title}>{card.designation}</Text> : null}
            <View style={styles.details}>
              <DetailRow icon="card-outline" label="Employee ID" value={card.employeeCode} />
              <DetailRow icon="business-outline" label="Department" value={card.department} />
              <DetailRow icon="mail-outline" label="Email" value={card.workEmail} />
              <DetailRow icon="call-outline" label="Phone" value={card.phone} />
            </View>
            <View style={styles.wave} />
          </View>
        </View>
        <View style={styles.col}>
          <Text style={styles.faceLabel}>Back</Text>
          <View style={styles.card}>
            {card.companyLogoUrl ? (
              <Image source={{ uri: card.companyLogoUrl }} style={styles.logo} resizeMode="contain" />
            ) : (
              <Text style={styles.company}>{company}</Text>
            )}
            <View style={styles.greenBar} />
            <View style={styles.backPanel}>
              {qr ? <Image source={{ uri: qr }} style={styles.qr} /> : <View style={styles.qrPlaceholder} />}
              <Text style={styles.scan}>Scan to verify</Text>
              <View style={styles.backMeta}>
                <DetailRow icon="globe-outline" label="Website" value={website} />
                <DetailRow icon="call-outline" label="Office phone" value={companyPhone} />
              </View>
            </View>
            <View style={styles.dates}>
              <View>
                <Text style={styles.dateLbl}>Issue date</Text>
                <Text style={styles.dateVal}>{issue || "—"}</Text>
              </View>
              <View style={styles.dateRight}>
                <Text style={styles.dateLbl}>Valid until</Text>
                <Text style={styles.dateVal}>{validUntil || "—"}</Text>
              </View>
            </View>
            <Text style={styles.disclaimer}>Property of {company}. If found, please return to HR.</Text>
          </View>
        </View>
      </View>
      <Pressable
        onPress={() => void share()}
        style={({ pressed }) => [styles.shareBtn, { opacity: pressed ? 0.85 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel="Share ID card"
      >
        <Ionicons name="share-outline" size={18} color="#FFFFFF" />
        <Text style={styles.shareLabel}>Share ID card</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  row: { flexDirection: "row", gap: 10 },
  col: { flex: 1, minWidth: 0 },
  faceLabel: {
    marginBottom: 6,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: "#94a3b8"
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    paddingTop: 12,
    minHeight: 320
  },
  logo: { height: 24, width: 120, marginHorizontal: 12 },
  company: { marginHorizontal: 12, fontSize: 12, fontWeight: "800", color: "#0f172a" },
  photoBand: {
    height: 88,
    marginTop: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  photoLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: CARD_BRAND
  },
  photo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: "#FFFFFF",
    backgroundColor: "#ecfdf5"
  },
  photoFallback: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: "#FFFFFF",
    backgroundColor: "#ecfdf5",
    alignItems: "center",
    justifyContent: "center"
  },
  photoInitials: { color: CARD_BRAND, fontWeight: "800", fontSize: 22 },
  name: {
    marginTop: 8,
    paddingHorizontal: 10,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
    color: "#0f172a"
  },
  title: {
    marginTop: 2,
    textAlign: "center",
    fontSize: 10,
    fontWeight: "700",
    color: CARD_BRAND
  },
  details: { paddingHorizontal: 10, marginTop: 10, gap: 6, paddingBottom: 28 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  detailIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: CARD_BRAND,
    alignItems: "center",
    justifyContent: "center"
  },
  detailText: { flex: 1, minWidth: 0 },
  detailLabel: { fontSize: 8, fontWeight: "700", letterSpacing: 0.8, color: "#94a3b8", textTransform: "uppercase" },
  detailValue: { fontSize: 10, fontWeight: "700", color: "#0f172a" },
  wave: { position: "absolute", left: 0, right: 0, bottom: 0, height: 10, backgroundColor: CARD_BRAND },
  greenBar: { height: 4, backgroundColor: CARD_BRAND, marginTop: 10 },
  backPanel: {
    margin: 10,
    padding: 10,
    borderRadius: 14,
    backgroundColor: "#f8fafc",
    alignItems: "center"
  },
  qr: { width: 88, height: 88, backgroundColor: "#FFFFFF" },
  qrPlaceholder: { width: 88, height: 88, borderRadius: 8, backgroundColor: "#e2e8f0" },
  scan: { marginTop: 6, fontSize: 10, fontWeight: "700", color: "#334155" },
  backMeta: { alignSelf: "stretch", marginTop: 10, gap: 6 },
  dates: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 12, marginTop: 4 },
  dateRight: { alignItems: "flex-end" },
  dateLbl: { fontSize: 8, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase", color: CARD_BRAND },
  dateVal: { marginTop: 2, fontSize: 10, fontWeight: "700", color: "#0f172a" },
  disclaimer: {
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 10,
    textAlign: "center",
    fontSize: 8,
    color: "#64748b"
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 10,
    backgroundColor: CARD_BRAND
  },
  shareLabel: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" }
});
