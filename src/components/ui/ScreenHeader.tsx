import React, { useCallback } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { useAppTheme } from "@hooks/useAppTheme";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  children?: React.ReactNode;
  showBack?: boolean;
  onBack?: () => void;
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
  const { theme } = useAppTheme();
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
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
          paddingTop: applyTopSafeArea ? topInset + theme.spacing(1.5) : undefined
        }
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
          <Text style={[styles.backLabel, { color: theme.colors.primary }]}>Back</Text>
        </Pressable>
      ) : null}
      <View style={styles.row}>
        {icon ? (
          <View
            style={[
              styles.iconSquare,
              {
                backgroundColor: theme.colors.chipInactiveBg,
                borderColor: theme.colors.border
              }
            ]}
          >
            <Ionicons name={icon} size={22} color={theme.colors.text} />
          </View>
        ) : null}
        <View style={styles.textCol}>
          <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>{subtitle}</Text>
          ) : null}
        </View>
      </View>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingBottom: 12
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    marginLeft: -4,
    alignSelf: "flex-start"
  },
  backLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: -2
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  iconSquare: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth
  },
  textCol: {
    flex: 1
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.3
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13
  }
});
