import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { theme } from "@theme/theme";

interface EmptyStateProps {
  title: string;
  message?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, message }) => (
  <View style={styles.container}>
    <Text style={styles.title}>{title}</Text>
    {message != null && message !== "" ? (
      <Text style={styles.message}>{message}</Text>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(5)
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing(1),
    textAlign: "center"
  },
  message: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: "center"
  }
});
