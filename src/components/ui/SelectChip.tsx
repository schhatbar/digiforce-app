import { Pressable, StyleSheet, Text } from "react-native";
import { useAppTheme } from "@hooks/useAppTheme";

type Props = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  badge?: string | number;
};

/** Compact pill used for year, month, and section filters. */
export function SelectChip({ label, selected, onPress, badge }: Props) {
  const { theme } = useAppTheme();
  const text = badge != null && badge !== "" ? `${label} · ${badge}` : label;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      accessibilityLabel={text}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.colors.primaryLight : theme.colors.chipInactiveBg,
          borderColor: selected ? `${theme.colors.primary}66` : theme.colors.border
        },
        pressed && styles.pressed
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: selected ? theme.colors.primaryDark : theme.colors.text }
        ]}
      >
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 8
  },
  label: {
    fontSize: 13,
    fontWeight: "700"
  },
  pressed: {
    opacity: 0.85
  }
});
