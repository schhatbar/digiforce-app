import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "@components/ui/AppButton";
import { theme } from "@theme/theme";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Something went wrong",
  message = "We could not load this data. Please try again.",
  onRetry
}) => (
  <View style={styles.wrap}>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.message}>{message}</Text>
    {onRetry != null ? (
      <View style={styles.btn}>
        <AppButton label="Retry" onPress={onRetry} variant="outline" />
      </View>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(4)
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2),
    textAlign: "center"
  },
  message: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    textAlign: "center",
    lineHeight: 22
  },
  btn: {
    marginTop: theme.spacing(4),
    width: "100%",
    maxWidth: 200
  }
});
