import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { displayText } from "@utils/displayValue";
import { theme } from "@theme/theme";

interface ProfileInfoRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: unknown;
  isLast?: boolean;
}

export const ProfileInfoRow: React.FC<ProfileInfoRowProps> = ({
  icon,
  label,
  value,
  isLast = false
}) => (
  <View style={[styles.row, !isLast && styles.rowBorder]}>
    <View style={styles.iconWrap}>
      <Ionicons name={icon} size={18} color={theme.colors.primary} />
    </View>
    <View style={styles.body}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{displayText(value, "—")}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(3),
    paddingVertical: theme.spacing(3)
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center"
  },
  body: {
    flex: 1,
    paddingTop: 1
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 2
  },
  value: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
    color: theme.colors.text
  }
});
