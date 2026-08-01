import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import {
  buildTheme,
  DEFAULT_THEME_PRESET_ID,
  syncThemeObject,
  THEME_PRESETS,
  type AppTheme,
  type ThemePresetId
} from "@theme/theme";

const THEME_STORAGE_KEY = "digiforce_theme_preset";

async function readStoredPreset(): Promise<ThemePresetId | null> {
  try {
    if (Platform.OS === "web") {
      const value = globalThis.localStorage?.getItem(THEME_STORAGE_KEY);
      return isPresetId(value) ? value : null;
    }
    const value = await SecureStore.getItemAsync(THEME_STORAGE_KEY);
    return isPresetId(value) ? value : null;
  } catch {
    return null;
  }
}

async function writeStoredPreset(id: ThemePresetId): Promise<void> {
  try {
    if (Platform.OS === "web") {
      globalThis.localStorage?.setItem(THEME_STORAGE_KEY, id);
      return;
    }
    await SecureStore.setItemAsync(THEME_STORAGE_KEY, id);
  } catch {
    // ignore persistence failures
  }
}

function isPresetId(value: string | null | undefined): value is ThemePresetId {
  return THEME_PRESETS.some(p => p.id === value);
}

interface AppThemeContextValue {
  presetId: ThemePresetId;
  theme: AppTheme;
  setPresetId: (id: ThemePresetId) => void;
  presets: typeof THEME_PRESETS;
}

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

export const AppThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [presetId, setPresetIdState] = useState<ThemePresetId>(DEFAULT_THEME_PRESET_ID);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const stored = await readStoredPreset();
      if (!cancelled && stored != null) {
        const next = buildTheme(stored);
        syncThemeObject(next);
        setPresetIdState(stored);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setPresetId = useCallback((id: ThemePresetId) => {
    const next = buildTheme(id);
    syncThemeObject(next);
    setPresetIdState(id);
    void writeStoredPreset(id);
  }, []);

  const theme = useMemo(() => buildTheme(presetId), [presetId]);

  const value = useMemo(
    () => ({
      presetId,
      theme,
      setPresetId,
      presets: THEME_PRESETS
    }),
    [presetId, theme, setPresetId]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
};

export function useAppTheme(): AppThemeContextValue {
  const ctx = useContext(AppThemeContext);
  if (ctx == null) {
    throw new Error("useAppTheme must be used within AppThemeProvider");
  }
  return ctx;
}
