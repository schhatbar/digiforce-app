import React from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "@theme/theme";

interface FormFieldStackProps {
  children: React.ReactNode;
}

/** Consistent vertical spacing between form fields inside a card. */
export const FormFieldStack: React.FC<FormFieldStackProps> = ({ children }) => (
  <View style={styles.stack}>{children}</View>
);

const FIELD_GAP = theme.spacing(3);

export const formFieldStyles = StyleSheet.create({
  stack: {
    gap: FIELD_GAP
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing(1)
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: FIELD_GAP
  },
  rowItem: {
    flex: 1,
    minWidth: 0
  }
});

const styles = formFieldStyles;
