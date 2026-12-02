import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton } from "@components/ui/AppButton";
import { BottomSheetModal } from "@components/ui/BottomSheetModal";
import { theme } from "@theme/theme";

type Props = {
  visible: boolean;
  title: string;
  onClose: () => void;
  onApply: () => void;
  onClear?: () => void;
  children: React.ReactNode;
};

/**
 * Shared list-filter sheet. Fields edit a draft; nothing hits the list until Apply.
 */
export function ListFilterSheet({
  visible,
  title,
  onClose,
  onApply,
  onClear,
  children
}: Props) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={title}
      scrollable
      maxHeight="88%"
      headerRight={
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close filters">
          <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
        </Pressable>
      }
      footer={
        <View style={styles.footer}>
          <AppButton label="Apply filters" onPress={onApply} />
          {onClear ? (
            <Pressable onPress={onClear} style={styles.clearBtn} accessibilityRole="button">
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          ) : null}
        </View>
      }
    >
      {children}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  footer: {
    gap: theme.spacing(1)
  },
  clearBtn: {
    alignItems: "center",
    paddingVertical: theme.spacing(1.5)
  },
  clearText: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.colors.textSecondary
  }
});
