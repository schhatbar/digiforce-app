import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { statusTone } from "@utils/salesDocFormat";

interface Props {
  status: string | null | undefined;
  label: string | null | undefined;
}

/** Soft status pill for quotations, orders, dispatches and invoice states. */
export const SalesDocStatusChip: React.FC<Props> = ({ status, label }) => {
  if (!label) return null;
  const tone = statusTone(status);
  return (
    <View style={[styles.chip, { backgroundColor: tone.bg }]}>
      <Text style={[styles.text, { color: tone.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3
  },
  text: {
    fontSize: 12,
    fontWeight: "700"
  }
});
