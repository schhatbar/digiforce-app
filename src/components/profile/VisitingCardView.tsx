import React from "react";
import { Image, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppToast } from "@hooks/useAppToast";
import type { EmployeeCardPayload } from "@api/hrCardsApi";
import {
  CARD_BRAND,
  displayCardCompanyName,
  displayCompanyPhone,
  displayWebsite,
  isPresentCardValue
} from "./cardTheme";

interface VisitingCardViewProps {
  card: EmployeeCardPayload;
}

const Focus: React.FC<{ icon: keyof typeof Ionicons.glyphMap; label: string }> = ({ icon, label }) => (
  <View style={styles.focusRow}>
    <View style={styles.focusIcon}>
      <Ionicons name={icon} size={11} color="#FFFFFF" />
    </View>
    <Text style={styles.focusText}>{label}</Text>
  </View>
);

function ContactLine({ icon, value }: { icon: keyof typeof Ionicons.glyphMap; value?: string | null }) {
  if (!isPresentCardValue(value)) return null;
  return (
    <View style={styles.contactRow}>
      <View style={styles.focusIcon}>
        <Ionicons name={icon} size={11} color="#FFFFFF" />
      </View>
      <Text style={styles.contactText} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export const VisitingCardView: React.FC<VisitingCardViewProps> = ({ card }) => {
  const toast = useAppToast();
  const shareUrl = String(card.shareUrl || "").trim();
  const website = displayWebsite(card.website);
  const company = displayCardCompanyName(card.companyName);
  const officePhone = displayCompanyPhone(card.companyPhone);

  const share = async () => {
    if (!shareUrl) {
      toast.error("Share link is not ready yet.");
      return;
    }
    try {
      await Share.share({
        message: `${card.fullName} — Digitological visiting card\n${shareUrl}`,
        title: `${card.fullName} visiting card`
      });
    } catch {
      toast.error("Could not open share sheet.");
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.faceLabel}>Front</Text>
      <View style={styles.card}>
        <View style={styles.left}>
          {card.companyLogoUrl ? (
            <Image source={{ uri: card.companyLogoUrl }} style={styles.logo} resizeMode="contain" />
          ) : (
            <Text style={styles.company}>{company}</Text>
          )}
          <Text style={styles.name} numberOfLines={2}>
            {(card.fullName || "").toUpperCase()}
          </Text>
          {isPresentCardValue(card.designation) ? <Text style={styles.title}>{card.designation}</Text> : null}
          <View style={styles.rule} />
          <Focus icon="rocket-outline" label="Digital Transformation" />
          <Focus icon="code-slash-outline" label="Enterprise Applications" />
          <Focus icon="cloud-outline" label="Cloud · Microservices · AI" />
          <Text style={styles.web}>{website}</Text>
        </View>
        <View style={styles.accent} />
      </View>

      <Text style={styles.faceLabel}>Back</Text>
      <View style={styles.cardBack}>
        {card.companyLogoUrl ? (
          <Image source={{ uri: card.companyLogoUrl }} style={styles.logo} resizeMode="contain" />
        ) : (
          <Text style={styles.company}>{company}</Text>
        )}
        <ContactLine icon="call-outline" value={card.phone} />
        <ContactLine icon="mail-outline" value={card.workEmail} />
        <ContactLine icon="globe-outline" value={website} />
        <ContactLine icon="call-outline" value={officePhone} />
        <ContactLine icon="location-outline" value={card.officeAddress || card.location} />
      </View>

      <Pressable
        onPress={() => void share()}
        style={({ pressed }) => [styles.shareBtn, { opacity: pressed ? 0.85 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel="Share visiting card"
      >
        <Ionicons name="share-outline" size={18} color="#FFFFFF" />
        <Text style={styles.shareLabel}>Share visiting card</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  faceLabel: {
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
    minHeight: 176,
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#e2e8f0"
  },
  cardBack: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0"
  },
  left: {
    flex: 1,
    padding: 14,
    justifyContent: "space-between"
  },
  accent: {
    width: 10,
    backgroundColor: CARD_BRAND
  },
  logo: { width: 140, height: 28 },
  company: { color: "#0f172a", fontSize: 13, fontWeight: "800" },
  name: { marginTop: 10, color: "#0f172a", fontSize: 16, fontWeight: "800", letterSpacing: 0.4 },
  title: { marginTop: 2, color: CARD_BRAND, fontSize: 12, fontWeight: "700" },
  rule: { marginTop: 8, width: 48, height: 2, backgroundColor: CARD_BRAND },
  focusRow: { marginTop: 6, flexDirection: "row", alignItems: "center", gap: 8 },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  focusIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: CARD_BRAND,
    alignItems: "center",
    justifyContent: "center"
  },
  focusText: { color: "#334155", fontSize: 11, fontWeight: "600" },
  contactText: { flex: 1, color: "#334155", fontSize: 12, fontWeight: "600" },
  web: { marginTop: 10, color: CARD_BRAND, fontSize: 11 },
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
