import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DigiForceLogo } from "@components/ui/DigiForceLogo";
import { APP_NAME } from "@config/appConfig";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { useAppTheme } from "@hooks/useAppTheme";

interface HomeTopBarProps {
  onMenuPress: () => void;
  onProfilePress?: () => void;
}

export const HomeTopBar: React.FC<HomeTopBarProps> = ({
  onMenuPress,
  onProfilePress
}) => {
  const { topInset } = useLayoutInsets();
  const { theme } = useAppTheme();

  return (
    <View
      style={[
        styles.bar,
        {
          paddingTop: topInset + theme.spacing(1),
          backgroundColor: theme.colors.clayCanvas
        }
      ]}
    >
      <Pressable
        onPress={onMenuPress}
        accessibilityRole="button"
        accessibilityLabel="Open menu"
        hitSlop={10}
        style={({ pressed }) => [
          styles.iconBtn,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.clayHighlight,
            ...theme.shadow.clay
          },
          pressed && styles.pressed
        ]}
      >
        <Ionicons name="menu-outline" size={22} color={theme.colors.text} />
      </Pressable>

      <View style={styles.brand}>
        <DigiForceLogo size={28} />
        <Text style={[styles.brandName, { color: theme.colors.text }]}>{APP_NAME}</Text>
      </View>

      {onProfilePress != null ? (
        <Pressable
          onPress={onProfilePress}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          hitSlop={10}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.clayHighlight,
              ...theme.shadow.clay
            },
            pressed && styles.pressed
          ]}
        >
          <Ionicons name="person-circle-outline" size={24} color={theme.colors.text} />
        </Pressable>
      ) : (
        <View style={styles.iconBtnPlaceholder} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderTopWidth: 1.5,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0
  },
  iconBtnPlaceholder: {
    width: 44,
    height: 44
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.94
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  brandName: {
    fontSize: 17,
    fontWeight: "700"
  }
});
