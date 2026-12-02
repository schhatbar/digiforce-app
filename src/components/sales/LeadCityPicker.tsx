import React from "react";
import { StyleSheet, View } from "react-native";
import { CityAutocomplete, type CitySelection } from "@components/sales/CityAutocomplete";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { theme } from "@theme/theme";

export type { CitySelection };

interface LeadCityPickerProps {
  value?: string;
  state?: string;
  country?: string;
  onChange: (selection: CitySelection) => void;
  disabled?: boolean;
}

export const LeadCityPicker: React.FC<LeadCityPickerProps> = ({
  value,
  state = "",
  country = "",
  onChange,
  disabled = false
}) => (
  <CityAutocomplete
    city={value ?? ""}
    state={state}
    country={country}
    onChange={onChange}
    disabled={disabled}
    label="City"
  />
);

export function ReadonlyLocationFields({
  state,
  country
}: {
  state?: string;
  country?: string;
}) {
  return (
    <View style={styles.readonlyRow}>
      <View style={styles.readonlyCol}>
        <LabelValueRow label="State" value={state} layout="stacked" isLast />
      </View>
      <View style={styles.readonlyCol}>
        <LabelValueRow label="Country" value={country} layout="stacked" isLast />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  readonlyRow: {
    flexDirection: "row",
    gap: theme.spacing(3)
  },
  readonlyCol: {
    flex: 1
  }
});
