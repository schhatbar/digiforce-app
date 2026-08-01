import React from "react";
import { StyleSheet, View, type ViewProps } from "react-native";
import { useAppTheme } from "@hooks/useAppTheme";

interface AppCardProps extends ViewProps {
  children: React.ReactNode;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  style,
  ...rest
}) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          ...theme.shadow.card
        },
        style
      ]}
      {...rest}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth
  }
});
