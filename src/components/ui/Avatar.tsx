import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { theme } from "@theme/theme";

interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] ?? "").toUpperCase() + (parts[1][0] ?? "").toUpperCase();
  }
  return (name[0] ?? "?").toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  avatarUrl,
  size = 40
}) => {
  if (avatarUrl) {
    return (
      <Image
        source={{ uri: avatarUrl }}
        style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
        accessibilityLabel={name}
      />
    );
  }
  return (
    <View
      style={[
        styles.fallback,
        { width: size, height: size, borderRadius: size / 2 }
      ]}
    >
      <Text style={[styles.initials, { fontSize: size * 0.4 }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    backgroundColor: theme.colors.border
  },
  fallback: {
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center"
  },
  initials: {
    color: "#FFFFFF",
    fontWeight: "600"
  }
});
