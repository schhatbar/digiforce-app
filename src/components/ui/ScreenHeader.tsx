import React, { useCallback } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { theme } from "@theme/theme";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  children?: React.ReactNode;
  /** Defaults to true when the navigator can go back (stack module screens). */
  showBack?: boolean;
  onBack?: () => void;
  /** Pad below the status bar. Defaults to true when the back button is shown. */
  includeTopSafeArea?: boolean;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  icon,
  children,
  showBack,
  onBack,
  includeTopSafeArea
}) => {
  const navigation = useNavigation();
  const { topInset } = useLayoutInsets();
  const canGoBack = navigation.canGoBack();
  const showBackButton = showBack ?? canGoBack;
  const applyTopSafeArea = includeTopSafeArea ?? true;

  const handleBack = useCallback(() => {
    if (onBack) {
      onBack();
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation, onBack]);

  return (
    <View
      style={[
        styles.wrap,
        applyTopSafeArea ? { paddingTop: topInset + theme.spacing(2) } : null
      ]}
    >
      {showBackButton ? (
        <Pressable
          style={styles.backRow}
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
        >
          <Ionicons name="chevron-back" size={22} color={theme.colors.primary} />
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>
      ) : null}
      <View style={styles.row}>
        {icon ? (
          <View style={styles.iconCircle}>
            <Ionicons name={icon} size={22} color={theme.colors.primary} />
          </View>
        ) : null}
        <View style={styles.textCol}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: theme.spacing(4),
    paddingBottom: theme.spacing(3)
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.spacing(2),
    marginLeft: -theme.spacing(1),
    alignSelf: "flex-start"
  },
  backLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: theme.colors.primary,
    marginLeft: -2
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(3)
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center"
  },
  textCol: {
    flex: 1
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: theme.colors.text,
    letterSpacing: -0.3
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    color: theme.colors.textSecondary
  }
});
