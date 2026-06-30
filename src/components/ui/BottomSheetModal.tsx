import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle
} from "react-native";
import { useBottomSheetBottomPadding } from "@hooks/useLayoutInsets";
import { theme } from "@theme/theme";

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  sheetStyle?: StyleProp<ViewStyle>;
  scrollable?: boolean;
  maxHeight?: number | `${number}%`;
}

/** Bottom sheet overlay — sits above tab bar and home indicator. */
export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  visible,
  onClose,
  title,
  headerRight,
  children,
  footer,
  sheetStyle,
  scrollable = false,
  maxHeight
}) => {
  const bottomPadding = useBottomSheetBottomPadding(theme.spacing(3));
  const sheetMaxHeight = maxHeight ?? (scrollable ? "70%" : undefined);

  const body = scrollable ? (
    <ScrollView
      style={sheetMaxHeight != null ? styles.scrollBody : undefined}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    children
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      presentationStyle="overFullScreen"
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" />
        <Pressable
          style={[
            styles.sheet,
            sheetMaxHeight != null ? { maxHeight: sheetMaxHeight } : null,
            { paddingBottom: bottomPadding },
            sheetStyle
          ]}
          onPress={e => e.stopPropagation()}
        >
          {title != null || headerRight != null ? (
            <View style={styles.header}>
              {title != null ? (
                <Text style={[styles.title, headerRight != null && styles.titleWithAction]}>
                  {title}
                </Text>
              ) : (
                <View style={styles.headerSpacer} />
              )}
              {headerRight}
            </View>
          ) : null}
          {body}
          {footer}
        </Pressable>
      </View>
    </Modal>
  );
};

export const bottomSheetOptionStyles = StyleSheet.create({
  option: {
    paddingVertical: theme.spacing(3),
    paddingHorizontal: theme.spacing(3),
    borderRadius: 8,
    marginBottom: theme.spacing(1)
  },
  optionSelected: {
    backgroundColor: theme.colors.primary
  },
  optionText: {
    fontSize: 16,
    color: theme.colors.text
  },
  optionTextSelected: {
    color: "#FFFFFF",
    fontWeight: "600"
  }
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end"
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)"
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: theme.spacing(4),
    paddingTop: theme.spacing(4)
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing(3)
  },
  headerSpacer: {
    flex: 1
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: theme.colors.text
  },
  titleWithAction: {
    flex: 1
  },
  scrollBody: {
    flexGrow: 0
  }
});
