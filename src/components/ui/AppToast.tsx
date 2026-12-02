import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Toast, { BaseToastProps } from "react-native-toast-message";
import { theme } from "@theme/theme";

function SuccessToast({ text1 }: BaseToastProps) {
  return (
    <View style={[styles.base, styles.success]}>
      <Text style={styles.text}>{text1}</Text>
    </View>
  );
}

function ErrorToast({ text1 }: BaseToastProps) {
  return (
    <View style={[styles.base, styles.error]}>
      <Text style={styles.text}>{text1}</Text>
    </View>
  );
}

function InfoToast({ text1 }: BaseToastProps) {
  return (
    <View style={[styles.base, styles.info]}>
      <Text style={styles.text}>{text1}</Text>
    </View>
  );
}

const toastConfig = {
  success: SuccessToast,
  error: ErrorToast,
  info: InfoToast
};

export const AppToastHost: React.FC = () => (
  <Toast config={toastConfig} bottomOffset={48} />
);

const styles = StyleSheet.create({
  base: {
    marginHorizontal: theme.spacing(3),
    paddingHorizontal: theme.spacing(4),
    paddingVertical: theme.spacing(3),
    borderRadius: 12,
    maxWidth: "92%"
  },
  success: {
    backgroundColor: "#065F46"
  },
  error: {
    backgroundColor: "#991B1B"
  },
  info: {
    backgroundColor: theme.colors.primaryDark
  },
  text: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
    flexWrap: "wrap"
  }
});
