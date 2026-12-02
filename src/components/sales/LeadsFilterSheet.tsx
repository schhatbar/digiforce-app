import React, { useEffect, useState } from "react";
import { ListFilterSheet } from "@components/ui/ListFilterSheet";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { FilterSearchSelectField } from "@components/ui/FilterSearchSelectField";
import type { SalesPickerUser } from "@api/salesApi";
import type { SalesCity } from "@api/citiesApi";
import { LEAD_TYPES } from "@config/salesLeadTypes";
import { STAGE_LABELS, SPANCO_STAGES } from "@config/salesSpanco";
import type { LeadType } from "@types/domain";

const STAGE_OPTIONS = SPANCO_STAGES.map(stage => ({
  id: stage,
  label: STAGE_LABELS[stage]
}));

const LEAD_TYPE_OPTIONS = LEAD_TYPES.map(type => ({
  id: type.code,
  label: type.label
}));

const EMPTY: LeadsFilterValues = {
  assigneeId: null,
  leadType: null,
  stage: null,
  city: null
};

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
  const [draft, setDraft] = useState<LeadsFilterValues>(values);

  useEffect(() => {
    if (visible) setDraft(values);
  }, [visible, values]);

  return (
    <ListFilterSheet
      visible={visible}
      title="Filter leads"
      onClose={onClose}
      onApply={() => {
        onChange(draft);
        onClose();
      }}
      onClear={() => setDraft(EMPTY)}
    >
      <FilterSearchSelectField
        label="City"
        allLabel="All cities"
        searchPlaceholder="Search city name…"
        allowFreeText={false}
        options={cityOptions.map(city => ({
          id: city.name,
          label: city.state ? `${city.name}, ${city.state}` : city.name
        }))}
        value={draft.city}
        onChange={city => setDraft(current => ({ ...current, city }))}
      />
      <FilterSelectField
        label="Assignee"
        allLabel="All assignees"
        options={assigneeOptions.map(u => ({ id: u.id, label: u.name }))}
        value={draft.assigneeId}
        onChange={assigneeId => setDraft(current => ({ ...current, assigneeId }))}
      />
      <FilterSelectField
        label="Lead type"
        allLabel="All types"
        options={LEAD_TYPE_OPTIONS}
        value={draft.leadType}
        onChange={id => setDraft(current => ({ ...current, leadType: id as LeadType | null }))}
      />
      <FilterSelectField
        label="SPANCO stage"
        allLabel="All stages"
        options={STAGE_OPTIONS}
        value={draft.stage}
        onChange={stage => setDraft(current => ({ ...current, stage }))}
      />
    </ListFilterSheet>
  );
};
