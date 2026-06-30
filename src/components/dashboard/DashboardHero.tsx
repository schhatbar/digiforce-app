import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ModulePalette } from "@config/dashboardPalette";
import { displayText } from "@utils/displayValue";
import { theme } from "@theme/theme";

interface DashboardHeroProps {
  icon: keyof typeof Ionicons.glyphMap;
  eyebrow: string;
  value: unknown;
  hint?: string;
  palette: ModulePalette;
}

export const DashboardHero: React.FC<DashboardHeroProps> = ({
  icon,
  eyebrow,
  value,
  hint,
  palette
}) => (
  <View style={[styles.hero, { borderColor: `${palette.primary}33`, shadowColor: palette.primary }]}>
    <View style={[styles.heroGlow, { backgroundColor: palette.light }]} />
    <View style={styles.heroRow}>
      <View style={[styles.heroIconWrap, { backgroundColor: palette.light }]}>
        <Ionicons name={icon} size={28} color={palette.primary} />
      </View>
      <View style={styles.heroTextCol}>
        <Text style={styles.heroEyebrow}>{eyebrow}</Text>
        <Text style={[styles.heroValue, { color: palette.dark }]}>{displayText(value, "0")}</Text>
        {hint != null && hint !== "" ? <Text style={styles.heroHint}>{hint}</Text> : null}
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  hero: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    padding: theme.spacing(4),
    marginBottom: theme.spacing(3),
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3
  },
  heroGlow: {
    position: "absolute",
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    opacity: 0.65
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(3)
  },
  heroIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  heroTextCol: {
    flex: 1
  },
  heroEyebrow: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  heroValue: {
    marginTop: 2,
    fontSize: 36,
    fontWeight: "800",
    letterSpacing: -0.5
  },
  heroHint: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary
  }
});
