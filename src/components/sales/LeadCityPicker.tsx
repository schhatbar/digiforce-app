import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { CityAutocomplete, type CitySelection } from "@components/sales/CityAutocomplete";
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
        <Text style={styles.readonlyLabel}>State</Text>
        <Text style={styles.readonlyValue}>{state?.trim() ? state : "—"}</Text>
      </View>
      <View style={styles.readonlyCol}>
        <Text style={styles.readonlyLabel}>Country</Text>
        <Text style={styles.readonlyValue}>{country?.trim() ? country : "—"}</Text>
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
  },
  readonlyLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  readonlyValue: {
    fontSize: 14,
    color: theme.colors.text,
    paddingVertical: theme.spacing(2),
    paddingHorizontal: theme.spacing(3),
    borderRadius: 8,
    backgroundColor: theme.colors.background,
    overflow: "hidden"
  }
});
