import { DefaultTheme, type Theme } from "@react-navigation/native";

export type ThemePresetId =
  | "emerald"
  | "ocean"
  | "indigo"
  | "amber"
  | "rose"
  | "slate";

export interface ThemeColors {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  error: string;
  errorSurface: string;
  success: string;
  warning: string;
  link: string;
  sectionLabel: string;
  chipInactiveBg: string;
  heroCta: string;
  heroGradientStart: string;
  heroGradientEnd: string;
  tag: string;
  pastelBlue: string;
  pastelOrange: string;
  pastelPurple: string;
  pastelGreen: string;
  /** Soft tinted canvas for claymorphism home surfaces */
  clayCanvas: string;
  /** Near-white highlight edge for inflated clay surfaces */
  clayHighlight: string;
  /** Soft shadow tint for clay depth (typically primary-tinted) */
  clayShadow: string;
}

export interface ThemePreset {
  id: ThemePresetId;
  label: string;
  description: string;
  colors: ThemeColors;
}

/** Shared neutrals — white-based canvas for every combination */
const WHITE_BASE = {
  background: "#FFFFFF",
  surface: "#FFFFFF",
  text: "#111827",
  textSecondary: "#6B7280",
  border: "#E5E7EB",
  error: "#DC2626",
  errorSurface: "#FEF2F2",
  success: "#16A34A",
  warning: "#F59E0B",
  sectionLabel: "#9CA3AF",
  chipInactiveBg: "#F3F4F6",
  heroCta: "#111827",
  pastelBlue: "#E0F2FE",
  pastelOrange: "#FFEDD5",
  pastelPurple: "#EDE9FE",
  pastelGreen: "#D1FAE5",
  clayHighlight: "rgba(255,255,255,0.95)"
} as const;

function accentPalette(
  primary: string,
  primaryDark: string,
  primaryLight: string,
  heroGradientStart: string,
  heroGradientEnd: string,
  clayCanvas: string,
  clayShadow: string
): ThemeColors {
  return {
    ...WHITE_BASE,
    primary,
    primaryDark,
    primaryLight,
    link: primary,
    tag: primary,
    heroGradientStart,
    heroGradientEnd,
    clayCanvas,
    clayShadow
  };
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "emerald",
    label: "Emerald",
    description: "DigiForce green on white",
    colors: accentPalette(
      "#059669",
      "#047857",
      "#D1FAE5",
      "#ECFDF5",
      "#D1FAE5",
      "#EEF6F3",
      "#047857"
    )
  },
  {
    id: "ocean",
    label: "Ocean",
    description: "Blue accents on white",
    colors: accentPalette(
      "#0284C7",
      "#0369A1",
      "#E0F2FE",
      "#F0F9FF",
      "#E0F2FE",
      "#EEF5FA",
      "#0369A1"
    )
  },
  {
    id: "indigo",
    label: "Indigo",
    description: "Indigo accents on white",
    colors: accentPalette(
      "#4F46E5",
      "#4338CA",
      "#E0E7FF",
      "#EEF2FF",
      "#E0E7FF",
      "#F0F1FA",
      "#4338CA"
    )
  },
  {
    id: "amber",
    label: "Amber",
    description: "Warm amber on white",
    colors: accentPalette(
      "#D97706",
      "#B45309",
      "#FEF3C7",
      "#FFFBEB",
      "#FEF3C7",
      "#F9F5EB",
      "#B45309"
    )
  },
  {
    id: "rose",
    label: "Rose",
    description: "Rose accents on white",
    colors: accentPalette(
      "#E11D48",
      "#BE123C",
      "#FFE4E6",
      "#FFF1F2",
      "#FFE4E6",
      "#F9F0F2",
      "#BE123C"
    )
  },
  {
    id: "slate",
    label: "Slate",
    description: "Neutral slate on white",
    colors: accentPalette(
      "#475569",
      "#334155",
      "#E2E8F0",
      "#F8FAFC",
      "#E2E8F0",
      "#F1F4F7",
      "#334155"
    )
  }
];

export const DEFAULT_THEME_PRESET_ID: ThemePresetId = "emerald";

export function getThemePreset(id: ThemePresetId): ThemePreset {
  return THEME_PRESETS.find(p => p.id === id) ?? THEME_PRESETS[0];
}

export type ShadowStyle = {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
};

export interface AppTheme {
  colors: ThemeColors;
  radius: { sm: number; md: number; lg: number; xl: number; clay: number; pill: number };
  shadow: {
    card: ShadowStyle;
    soft: ShadowStyle;
    clay: ShadowStyle;
  };
  navigationTheme: Theme;
  spacing: (factor: number) => number;
}

const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  clay: 28,
  pill: 999
};

const shadowBase = {
  card: {
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2
  },
  soft: {
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3
  }
} as const;

function buildClayShadow(clayShadow: string): ShadowStyle {
  return {
    shadowColor: clayShadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6
  };
}

export function buildTheme(presetId: ThemePresetId = DEFAULT_THEME_PRESET_ID): AppTheme {
  const colors = getThemePreset(presetId).colors;
  return {
    colors,
    radius,
    shadow: {
      ...shadowBase,
      clay: buildClayShadow(colors.clayShadow)
    },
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
}

/**
 * Mutable theme object for StyleSheet modules that import `@theme/theme`.
 * ThemeProvider keeps `colors` in sync so new StyleSheet evaluations see the active palette.
 * Prefer `useAppTheme()` for runtime UI that must update immediately.
 */
export const theme: AppTheme = buildTheme(DEFAULT_THEME_PRESET_ID);

export function syncThemeObject(next: AppTheme): void {
  theme.colors = next.colors;
  theme.shadow = next.shadow;
  theme.navigationTheme = next.navigationTheme;
}
