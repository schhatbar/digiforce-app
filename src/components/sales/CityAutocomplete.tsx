import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { listSalesCities, type SalesCity } from "@api/citiesApi";
import { AppTextInput } from "@components/ui/AppTextInput";
import { theme } from "@theme/theme";

export interface CitySelection {
  city: string;
  state: string;
  country: string;
}

function cityLabel(city: { name: string; state?: string }): string {
  const state = city.state?.trim();
  return state ? `${city.name}, ${state}` : city.name;
}

function citiesMatch(
  a: { name: string; state?: string },
  b: { name: string; state?: string }
): boolean {
  return (
    a.name.trim().toLowerCase() === b.name.trim().toLowerCase() &&
    (a.state ?? "").trim().toLowerCase() === (b.state ?? "").trim().toLowerCase()
  );
}

interface CityAutocompleteProps {
  city?: string;
  state?: string;
  country?: string;
  onChange: (selection: CitySelection) => void;
  disabled?: boolean;
  label?: string;
}

export const CityAutocomplete: React.FC<CityAutocompleteProps> = ({
  city = "",
  state = "",
  country = "",
  onChange,
  disabled = false,
  label = "City"
}) => {
  const [query, setQuery] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [focused, setFocused] = useState(false);
  const selectingRef = useRef(false);

  const selectedCity = useMemo(() => {
    const name = city.trim();
    if (!name) return null;
    return { name, state: state.trim(), country: country.trim() || "India" };
  }, [city, state, country]);

  const displayValue = selectedCity && !focused ? cityLabel(selectedCity) : query;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: cities = [], isLoading, isFetching } = useQuery({
    queryKey: ["sales-cities", "picker", debouncedQ, city, state],
    queryFn: () =>
      listSalesCities({
        q: debouncedQ || undefined,
        limit: 25,
        includeName: city || undefined,
        includeState: state || undefined
      }),
    enabled: !disabled
  });

  const suggestions = useMemo(() => {
    const q = debouncedQ.toLowerCase();
    return cities
      .filter(item => item.name.trim() !== "")
      .filter(item => {
        if (!q) return true;
        const name = item.name.toLowerCase();
        const st = (item.state ?? "").toLowerCase();
        return name.includes(q) || st.includes(q);
      })
      .slice(0, 25);
  }, [cities, debouncedQ]);

  const showSuggestions = focused && !disabled;

  const selectCity = (item: SalesCity) => {
    onChange({
      city: item.name.trim(),
      state: (item.state ?? "").trim(),
      country: (item.country ?? "India").trim()
    });
    setQuery("");
    setFocused(false);
  };

  const clearSelection = () => {
    onChange({ city: "", state: "", country: "" });
    setQuery("");
  };

  const handleBlur = () => {
    setTimeout(() => {
      if (selectingRef.current) {
        selectingRef.current = false;
        return;
      }
      setFocused(false);
      setQuery("");
    }, 150);
  };

  return (
    <View style={styles.wrap}>
      <AppTextInput
        label={isLoading && focused ? `${label} (loading…)` : label}
        value={displayValue}
        onChangeText={text => {
          setQuery(text);
          setFocused(true);
          if (selectedCity && text !== cityLabel(selectedCity)) {
            onChange({ city: "", state: "", country: "" });
          }
        }}
        onFocus={() => {
          setFocused(true);
          if (selectedCity) setQuery("");
        }}
        onBlur={handleBlur}
        placeholder="Search city…"
        autoCapitalize="words"
        autoCorrect={false}
        editable={!disabled}
      />

      {selectedCity && !disabled && !focused ? (
        <Pressable
          onPress={clearSelection}
          style={styles.selectedChip}
          accessibilityLabel="Clear selected city"
        >
          <Ionicons name="location" size={16} color={theme.colors.primary} />
          <Text style={styles.selectedChipText} numberOfLines={1}>
            {cityLabel(selectedCity)}
            {selectedCity.country ? ` · ${selectedCity.country}` : ""}
          </Text>
          <Ionicons name="close-circle" size={18} color={theme.colors.textSecondary} />
        </Pressable>
      ) : null}

      {showSuggestions ? (
        <View style={styles.list}>
          {isLoading || isFetching ? (
            <Text style={styles.hint}>Loading cities…</Text>
          ) : suggestions.length === 0 ? (
            <Text style={styles.hint}>No matching cities. Try another spelling.</Text>
          ) : (
            suggestions.map(item => {
              const selected = selectedCity != null && citiesMatch(selectedCity, item);
              return (
                <Pressable
                  key={`${item.name}|${item.state ?? ""}`}
                  style={[styles.option, selected && styles.optionActive]}
                  onPressIn={() => {
                    selectingRef.current = true;
                  }}
                  onPress={() => selectCity(item)}
                >
                  <Text style={styles.optionTitle}>{cityLabel(item)}</Text>
                  {item.country ? <Text style={styles.optionMeta}>{item.country}</Text> : null}
                </Pressable>
              );
            })
          )}
        </View>
      ) : null}

      {!focused && !selectedCity ? (
        <Text style={styles.footerHint}>Start typing to search cities from master data.</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing(3)
  },
  selectedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginTop: -theme.spacing(2),
    marginBottom: theme.spacing(2),
    paddingHorizontal: theme.spacing(2.5),
    paddingVertical: theme.spacing(2),
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  selectedChipText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.primaryDark
  },
  list: {
    maxHeight: 220,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    overflow: "hidden"
  },
  hint: {
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2.5),
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  option: {
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2.5),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  optionActive: {
    backgroundColor: theme.colors.primaryLight
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  optionMeta: {
    marginTop: 2,
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  footerHint: {
    marginTop: -theme.spacing(1),
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 16
  }
});
