import { DefaultTheme, Theme } from "@react-navigation/native";

/** DigiForce emerald palette — matches web portal Login.jsx */
const colors = {
  primary: "#059669",
  primaryDark: "#047857",
  primaryLight: "#D1FAE5",
  background: "#ECFDF5",
  surface: "#FFFFFF",
  text: "#111827",
  textSecondary: "#6B7280",
  border: "#D1D5DB",
  error: "#DC2626",
  errorSurface: "#FEF2F2",
  success: "#16A34A",
  warning: "#F59E0B"
};

export const theme = {
  colors,
  navigationTheme: {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.primary
    }
  } as Theme,
  spacing: (factor: number) => factor * 4
};
