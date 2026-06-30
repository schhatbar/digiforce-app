import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheetModal } from "@components/ui/BottomSheetModal";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { FilterSearchSelectField } from "@components/ui/FilterSearchSelectField";
import type { SalesPickerUser } from "@api/salesApi";
import type { SalesCity } from "@api/citiesApi";
import { LEAD_TYPES } from "@config/salesLeadTypes";
import { STAGE_LABELS, SPANCO_STAGES } from "@config/salesSpanco";
import type { LeadType } from "@types/domain";
import { theme } from "@theme/theme";

const STAGE_OPTIONS = SPANCO_STAGES.map(stage => ({
  id: stage,
  label: STAGE_LABELS[stage]
}));

const LEAD_TYPE_OPTIONS = LEAD_TYPES.map(type => ({
  id: type.code,
  label: type.label
}));

export interface LeadsFilterValues {
  assigneeId: string | null;
  leadType: LeadType | null;
  stage: string | null;
  city: string | null;
}

interface LeadsFilterSheetProps {
  visible: boolean;
  onClose: () => void;
  values: LeadsFilterValues;
  onChange: (values: LeadsFilterValues) => void;
  assigneeOptions: SalesPickerUser[];
  cityOptions: SalesCity[];
}

export const LeadsFilterSheet: React.FC<LeadsFilterSheetProps> = ({
  visible,
  onClose,
  values,
  onChange,
  assigneeOptions,
  cityOptions
}) => {
  const hasActiveFilters =
    values.assigneeId != null ||
    values.leadType != null ||
    values.stage != null ||
    values.city != null;

  const applyAndClose = (next: LeadsFilterValues) => {
    onChange(next);
    onClose();
  };

  const clearAll = () => {
    applyAndClose({ assigneeId: null, leadType: null, stage: null, city: null });
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Filter leads"
      scrollable
      maxHeight="85%"
      headerRight={
        <Pressable onPress={onClose} hitSlop={12}>
          <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
        </Pressable>
      }
      footer={
        hasActiveFilters ? (
          <View style={styles.footer}>
            <Pressable style={styles.clearBtn} onPress={clearAll}>
              <Text style={styles.clearText}>Clear all</Text>
            </Pressable>
          </View>
        ) : null
      }
    >
      <FilterSearchSelectField
        label="City"
        allLabel="All cities"
        searchPlaceholder="Search city name…"
        options={cityOptions.map(city => ({
          id: city.name,
          label: city.state ? `${city.name}, ${city.state}` : city.name
        }))}
        value={values.city}
        onChange={city => applyAndClose({ ...values, city })}
      />
      <FilterSelectField
        label="Assignee"
        allLabel="All assignees"
        options={assigneeOptions.map(u => ({ id: u.id, label: u.name }))}
        value={values.assigneeId}
        onChange={assigneeId => applyAndClose({ ...values, assigneeId })}
      />
      <FilterSelectField
        label="Lead type"
        allLabel="All types"
        options={LEAD_TYPE_OPTIONS}
        value={values.leadType}
        onChange={id => applyAndClose({ ...values, leadType: id as LeadType | null })}
      />
      <FilterSelectField
        label="SPANCO stage"
        allLabel="All stages"
        options={STAGE_OPTIONS}
        value={values.stage}
        onChange={stage => applyAndClose({ ...values, stage })}
      />
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  footer: {
    marginTop: theme.spacing(2)
  },
  clearBtn: {
    alignItems: "center",
    paddingVertical: theme.spacing(2)
  },
  clearText: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.colors.textSecondary
  }
});
