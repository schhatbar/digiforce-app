import React, { useMemo } from "react";
import { Image, StyleSheet, View } from "react-native";
import { APP_NAME } from "@config/appConfig";

const digiIcon = require("../../../assets/digi-icon.png");

const DEFAULT_BRAND_PUBLIC_ICON =
  "https://storage.googleapis.com/digitological-brand-public/public/brand/digitological-icon.png";

function resolveBrandLogoSource() {
  const explicit = String(process.env.EXPO_PUBLIC_BRAND_LOGO_URL || "").trim();
  if (explicit) return { uri: explicit };

  const brandBase = String(
    process.env.EXPO_PUBLIC_GCS_BRAND_PUBLIC_BASE_URL ||
      "https://storage.googleapis.com/digitological-brand-public"
  )
    .trim()
    .replace(/\/$/, "");
  if (brandBase) {
    return { uri: `${brandBase}/public/brand/digitological-icon.png` };
  }

  return { uri: DEFAULT_BRAND_PUBLIC_ICON };
}

interface DigiForceLogoProps {
  size?: number;
  label?: string;
}

export const DigiForceLogo: React.FC<DigiForceLogoProps> = ({
  size = 44,
  label = APP_NAME
}) => {
  const source = useMemo(() => resolveBrandLogoSource(), []);

  return (
    <View style={styles.wrapper} accessibilityLabel={label}>
      <Image
        source={source}
        accessibilityLabel={label}
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.18
        }}
        resizeMode="contain"
        defaultSource={digiIcon}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    justifyContent: "center"
  }
});
