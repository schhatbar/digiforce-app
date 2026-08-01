import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { DigiForceLogo } from "@components/ui/DigiForceLogo";
import { AppButton } from "@components/ui/AppButton";
import { APP_NAME } from "@config/appConfig";
import { useAppTheme } from "@hooks/useAppTheme";

interface FeaturedFocusCardProps {
  tag?: string;
  brandLabel?: string;
  meta?: string;
  headline: string;
  body?: string;
  ctaLabel: string;
  onPress: () => void;
}

/** Featured status card — primary Home focal point (clay inflated) */
export const FeaturedFocusCard: React.FC<FeaturedFocusCardProps> = ({
  tag = "Quick start",
  brandLabel = APP_NAME,
  meta,
  headline,
  body,
  ctaLabel,
  onPress
}) => {
  const { theme } = useAppTheme();

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.tag,
          {
            backgroundColor: theme.colors.primary,
            borderColor: theme.colors.clayHighlight,
            ...theme.shadow.clay
          }
        ]}
      >
        <Text style={styles.tagText}>{tag}</Text>
      </View>
      <View
        style={[
          styles.cardOuter,
          {
            borderColor: theme.colors.clayHighlight,
            ...theme.shadow.clay
          }
        ]}
      >
        <LinearGradient
          colors={[theme.colors.heroGradientStart, theme.colors.surface]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, { borderRadius: theme.radius.clay }]}
        >
          <View style={styles.brandRow}>
            <View style={styles.brandLeft}>
              <DigiForceLogo size={28} />
              <Text style={[styles.brandLabel, { color: theme.colors.text }]}>
                {brandLabel}
              </Text>
            </View>
            {meta != null && meta !== "" ? (
              <Text
                style={[styles.meta, { color: theme.colors.textSecondary }]}
                numberOfLines={1}
              >
                {meta}
              </Text>
            ) : null}
          </View>
          <Text style={[styles.headline, { color: theme.colors.text }]}>{headline}</Text>
          {body != null && body !== "" ? (
            <Text style={[styles.body, { color: theme.colors.textSecondary }]}>{body}</Text>
          ) : null}
          <AppButton label={ctaLabel} onPress={onPress} variant="dark" style={styles.cta} />
        </LinearGradient>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginTop: 4
  },
  tag: {
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    zIndex: 1,
    marginBottom: -10,
    borderTopWidth: 1.5,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0
  },
  tagText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.3
  },
  cardOuter: {
    borderRadius: 28,
    borderTopWidth: 1.5,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0,
    overflow: "hidden"
  },
  card: {
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 14
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 8
  },
  brandLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1
  },
  brandLabel: {
    fontSize: 14,
    fontWeight: "700"
  },
  meta: {
    fontSize: 12,
    flexShrink: 1,
    maxWidth: "40%"
  },
  headline: {
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 28,
    letterSpacing: -0.3,
    marginBottom: 8
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16
  },
  cta: {
    width: "100%"
  }
});
