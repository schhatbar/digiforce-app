import React, { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { HeaderCircleButton, HEADER_CIRCLE_BUTTON_SIZE } from "@components/ui/HeaderCircleButton";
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
  /** Bell + profile. Home and module hubs only — never inner list/detail screens. */
  right?: React.ReactNode;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  icon,
  children,
  showBack,
  onBack,
  includeTopSafeArea,
  right
}) => {
  const navigation = useNavigation();
  const { topInset } = useLayoutInsets();
  const { theme } = useAppTheme();
  const canGoBack = navigation.canGoBack();
  const showBackButton = showBack ?? canGoBack;
  const applyTopSafeArea = includeTopSafeArea ?? true;
  const paddingTop = applyTopSafeArea ? topInset + theme.spacing(1.5) : undefined;

  const handleBack = useCallback(() => {
    if (onBack) {
      onBack();
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation, onBack]);

  if (showBackButton) {
    return (
      <View
        style={[
          styles.innerWrap,
          {
            backgroundColor: theme.colors.surface,
            paddingTop
          }
        ]}
      >
        <View style={styles.innerRow}>
          <View style={styles.innerSide}>
            <HeaderCircleButton onPress={handleBack} accessibilityLabel="Go back" />
          </View>
          <View style={styles.innerTitleAbs} pointerEvents="none">
            <Text style={[styles.innerTitle, { color: theme.colors.text }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text
                style={[styles.innerSubtitle, { color: theme.colors.textSecondary }]}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
          <View style={[styles.innerSide, styles.innerSideRight]}>
            {right ?? <View style={styles.innerSideSpacer} />}
          </View>
        </View>
        {children}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
          paddingTop
        }
      ]}
    >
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
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingBottom: 12,
    overflow: "visible",
    zIndex: 2
  },
  innerWrap: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    overflow: "visible",
    zIndex: 2
  },
  innerRow: {
    minHeight: HEADER_CIRCLE_BUTTON_SIZE,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  innerSide: {
    minWidth: HEADER_CIRCLE_BUTTON_SIZE,
    minHeight: HEADER_CIRCLE_BUTTON_SIZE,
    justifyContent: "center",
    zIndex: 1
  },
  innerSideRight: {
    alignItems: "flex-end",
    flexShrink: 0
  },
  innerSideSpacer: {
    width: HEADER_CIRCLE_BUTTON_SIZE,
    height: HEADER_CIRCLE_BUTTON_SIZE
  },
  innerTitleAbs: {
    position: "absolute",
    left: HEADER_CIRCLE_BUTTON_SIZE + 8,
    right: HEADER_CIRCLE_BUTTON_SIZE + 8,
    alignItems: "center",
    justifyContent: "center"
  },
  innerTitle: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.2,
    textAlign: "center"
  },
  innerSubtitle: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center"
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
  right: {
    flexShrink: 0,
    overflow: "visible",
    zIndex: 2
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
