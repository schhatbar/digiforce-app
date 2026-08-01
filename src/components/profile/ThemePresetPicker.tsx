import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@hooks/useAppTheme";
import type { ThemePresetId } from "@theme/theme";

export const ThemePresetPicker: React.FC = () => {
  const { presetId, setPresetId, presets, theme } = useAppTheme();

  return (
    <View style={styles.wrap}>
      <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
        White canvas with your accent color. Applies across the app.
      </Text>
      <View style={styles.grid}>
        {presets.map(preset => {
          const selected = preset.id === presetId;
          return (
            <Pressable
              key={preset.id}
              onPress={() => setPresetId(preset.id as ThemePresetId)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${preset.label} theme`}
              style={({ pressed }) => [
                styles.card,
                {
                  borderColor: selected ? preset.colors.primary : theme.colors.border,
                  backgroundColor: theme.colors.surface
                },
                selected && { borderWidth: 2 },
                pressed && styles.pressed
              ]}
            >
              <View style={styles.swatches}>
                <View style={[styles.swatch, { backgroundColor: "#FFFFFF", borderColor: theme.colors.border }]} />
                <View style={[styles.swatch, { backgroundColor: preset.colors.primary }]} />
                <View style={[styles.swatch, { backgroundColor: preset.colors.primaryLight }]} />
              </View>
              <Text style={[styles.label, { color: theme.colors.text }]}>{preset.label}</Text>
              <Text style={[styles.desc, { color: theme.colors.textSecondary }]} numberOfLines={2}>
                {preset.description}
              </Text>
              {selected ? (
                <View style={styles.checkRow}>
                  <Ionicons name="checkmark-circle" size={16} color={preset.colors.primary} />
                  <Text style={[styles.checkText, { color: preset.colors.primary }]}>Selected</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: 12
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 4
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12
  },
  card: {
    width: "48%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 12
  },
  pressed: {
    opacity: 0.9
  },
  swatches: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10
  },
  swatch: {
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth
  },
  label: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 2
  },
  desc: {
    fontSize: 11,
    lineHeight: 15
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 8
  },
  checkText: {
    fontSize: 12,
    fontWeight: "700"
  }
});
