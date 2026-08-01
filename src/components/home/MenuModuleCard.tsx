import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ClaySurface } from "@components/ui/ClaySurface";
import { MOBILE_MODULE_UNAVAILABLE_MESSAGE } from "@config/mobileMenuConfig";
import { useAppTheme } from "@hooks/useAppTheme";

type TabIconName = keyof typeof Ionicons.glyphMap;

interface MenuModuleCardProps {
  label: string;
  icon: string;
  implemented: boolean;
  onPress?: () => void;
}

export const MenuModuleCard: React.FC<MenuModuleCardProps> = ({
  label,
  icon,
  implemented,
  onPress
}) => {
  const { theme } = useAppTheme();
  const iconName = (icon in Ionicons.glyphMap ? icon : "ellipse-outline") as TabIconName;

  if (implemented) {
    return (
      <ClaySurface
        onPress={onPress}
        accessibilityLabel={label}
        radius={theme.radius.xl}
        padding={theme.spacing(3)}
        style={styles.card}
      >
        <View style={styles.row}>
          <View
            style={[
              styles.iconWrap,
              {
                backgroundColor: theme.colors.primaryLight,
                borderColor: theme.colors.clayHighlight
              }
            ]}
          >
            <Ionicons name={iconName} size={22} color={theme.colors.primary} />
          </View>
          <View style={styles.body}>
            <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
            <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
              Open in mobile app
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={theme.colors.textSecondary}
            style={styles.chevron}
          />
        </View>
      </ClaySurface>
    );
  }

  return (
    <ClaySurface
      radius={theme.radius.xl}
      padding={theme.spacing(3)}
      backgroundColor={theme.colors.clayCanvas}
      style={styles.card}
    >
      <View style={styles.row}>
        <View
          style={[
            styles.iconWrap,
            {
              backgroundColor: theme.colors.chipInactiveBg,
              borderColor: theme.colors.clayHighlight
            }
          ]}
        >
          <Ionicons name="lock-closed-outline" size={20} color={theme.colors.textSecondary} />
        </View>
        <View style={styles.body}>
          <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
          <Text style={[styles.pendingMessage, { color: theme.colors.textSecondary }]}>
            {MOBILE_MODULE_UNAVAILABLE_MESSAGE}
          </Text>
        </View>
      </View>
    </ClaySurface>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 10
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  chevron: {
    marginLeft: 4
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderTopWidth: 1
  },
  body: {
    flex: 1
  },
  label: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2
  },
  hint: {
    fontSize: 13,
    fontWeight: "500"
  },
  pendingMessage: {
    fontSize: 13,
    lineHeight: 18
  }
});
