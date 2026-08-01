import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { AppButton } from "@components/ui/AppButton";
import { theme } from "@theme/theme";

interface HomeHeroBannerProps {
  title: string;
  ctaLabel: string;
  onPress: () => void;
}

export const HomeHeroBanner: React.FC<HomeHeroBannerProps> = ({
  title,
  ctaLabel,
  onPress
}) => {
  return (
    <LinearGradient
      colors={[theme.colors.heroGradientStart, theme.colors.heroGradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.banner}
    >
      <Text style={styles.title}>{title}</Text>
      <View style={styles.ctaWrap}>
        <AppButton label={ctaLabel} onPress={onPress} variant="dark" compact />
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  banner: {
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing(4),
    paddingVertical: theme.spacing(5),
    ...theme.shadow.soft
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.text,
    lineHeight: 26,
    textAlign: "center",
    marginBottom: theme.spacing(4)
  },
  ctaWrap: {
    alignItems: "center"
  }
});
