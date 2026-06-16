import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { APP_NAME } from "@config/appConfig";

const digiIcon = require("../../../assets/digi-icon.png");

interface DigiForceLogoProps {
  size?: number;
  label?: string;
}

export const DigiForceLogo: React.FC<DigiForceLogoProps> = ({
  size = 44,
  label = APP_NAME
}) => {
  return (
    <View style={styles.wrapper} accessibilityLabel={label}>
      <Image
        source={digiIcon}
        accessibilityLabel={label}
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.18
        }}
        resizeMode="contain"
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
