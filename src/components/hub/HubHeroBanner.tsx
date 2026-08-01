import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { AppButton } from "@components/ui/AppButton";
import { useAppTheme } from "@hooks/useAppTheme";

interface HubHeroBannerProps {
  title: string;
  subtitle?: string;
  ctaLabel: string;
  onPress: () => void;
  highlights?: { icon: keyof typeof Ionicons.glyphMap; label: string }[];
}

/** Inner-page hero — accent gradient + dark CTA + optional feature row */
export const HubHeroBanner: React.FC<HubHeroBannerProps> = ({
  title,
  subtitle,
  ctaLabel,
  onPress,
  highlights
}) => {
  const { theme } = useAppTheme();

  return (
    <View>
      <LinearGradient
        colors={[theme.colors.primaryDark, theme.colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.banner, theme.shadow.soft]}
      >
        <Text style={styles.title}>{title}</Text>
        {subtitle != null && subtitle !== "" ? (
          <Text style={styles.subtitle}>{subtitle}</Text>
        ) : null}
        <AppButton label={ctaLabel} onPress={onPress} variant="dark" compact style={styles.cta} />
      </LinearGradient>
      {highlights != null && highlights.length > 0 ? (
        <View style={styles.highlights}>
          {highlights.map(item => (
            <View key={item.label} style={styles.highlightItem}>
              <View
                style={[styles.highlightIcon, { backgroundColor: theme.colors.primaryLight }]}
              >
                <Ionicons name={item.icon} size={18} color={theme.colors.primaryDark} />
              </View>
              <Text style={[styles.highlightLabel, { color: theme.colors.text }]}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 20
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
    lineHeight: 26,
    marginBottom: 4
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.88)",
    lineHeight: 20,
    marginBottom: 16
  },
  cta: {
    alignSelf: "flex-start"
  },
  highlights: {
    flexDirection: "row",
    marginTop: 12,
    gap: 8
  },
  highlightItem: {
    flex: 1,
    alignItems: "center"
  },
  highlightIcon: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4
  },
  highlightLabel: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 14
  }
});
