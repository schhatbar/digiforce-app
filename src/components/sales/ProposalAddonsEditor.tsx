import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { listServiceAddons } from "@api/catalogApi";
import { BottomSheetModal } from "@components/ui/BottomSheetModal";
import { AppTextInput } from "@components/ui/AppTextInput";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import {
  catalogAddonToEditableLine,
  enrichProposalAddonLinesFromCatalog,
  formatAddonPrice,
  type EditableProposalAddonLine
} from "@utils/proposalAddonLines";
import { formatInr } from "@utils/proposalPackageLines";
import { theme } from "@theme/theme";

interface ProposalAddonsEditorProps {
  value: EditableProposalAddonLine[];
  onChange: (lines: EditableProposalAddonLine[]) => void;
  disabled?: boolean;
}

export const ProposalAddonsEditor: React.FC<ProposalAddonsEditorProps> = ({
  value,
  onChange,
  disabled = false
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);

  const { data: addons = [], isLoading } = useQuery({
    queryKey: ["catalog", "service-addons"],
    queryFn: listServiceAddons
  });

  const activeAddons = useMemo(
    () => addons.filter(a => a.isActive !== false),
    [addons]
  );

  const addonById = useMemo(() => {
    const map = new Map<string, Record<string, unknown>>();
    activeAddons.forEach(a => map.set(a.id, a as unknown as Record<string, unknown>));
    return map;
  }, [activeAddons]);

  useEffect(() => {
    if (isLoading || disabled || !addonById.size) return;
    const enriched = enrichProposalAddonLinesFromCatalog(value, addonById);
    if (enriched !== value) onChange(enriched);
  }, [isLoading, addonById, disabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedIds = new Set(value.map(l => String(l.addonId)).filter(Boolean));
  const availableAddons = activeAddons.filter(a => !selectedIds.has(a.id));

  const patchLine = (index: number, patch: Partial<EditableProposalAddonLine>) => {
    onChange(value.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  };

  const removeLine = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const addAddon = (addonId: string) => {
    const addon = activeAddons.find(a => a.id === addonId);
    if (!addon) return;
    onChange([...value, catalogAddonToEditableLine(addon)]);
    setPickerOpen(false);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Service add-ons</Text>
      <Text style={styles.subheading}>
        Optional extras from master data — shown to the client with descriptions and pricing.
      </Text>

      {!disabled ? (
        <Pressable
          style={[styles.addBtn, availableAddons.length === 0 && styles.addBtnDisabled]}
          onPress={() => setPickerOpen(true)}
          disabled={availableAddons.length === 0}
        >
          <Text style={styles.addBtnText}>
            {availableAddons.length === 0 ? "No add-ons in catalog" : "+ Add service add-on"}
          </Text>
        </Pressable>
      ) : null}

      {value.length === 0 ? (
        <Text style={styles.empty}>No add-ons selected.</Text>
      ) : (
        value.map((line, index) => (
          <View key={line._key} style={styles.card}>
            <View style={styles.includeRow}>
              <Text style={styles.includeLabel}>Pitch to client</Text>
              <Switch
                value={line.included !== false}
                onValueChange={included => patchLine(index, { included })}
                disabled={disabled}
              />
            </View>
            <AppTextInput
              label="Add-on name"
              value={line.name}
              onChangeText={name => patchLine(index, { name })}
              editable={!disabled}
            />
            <AppTextInput
              label="Description"
              value={line.description}
              onChangeText={description => patchLine(index, { description })}
              multiline
              editable={!disabled}
            />
            <View style={styles.priceRow}>
              <View style={styles.priceField}>
                <AppTextInput
                  label="Price (₹)"
                  value={String(line.unitPrice || 0)}
                  onChangeText={v => patchLine(index, { unitPrice: Number(v) || 0 })}
                  keyboardType="numeric"
                  editable={!disabled && line.included !== false}
                />
              </View>
              <View style={styles.priceField}>
                <AppTextInput
                  label="Qty"
                  value={String(line.quantity || 1)}
                  onChangeText={v =>
                    patchLine(index, { quantity: Math.max(1, Number(v) || 1) })
                  }
                  keyboardType="numeric"
                  editable={!disabled && line.included !== false}
                />
              </View>
            </View>
            <Text style={styles.lineTotal}>{formatAddonPrice(line)}</Text>
            {!disabled ? (
              <Pressable onPress={() => removeLine(index)}>
                <Text style={styles.removeText}>Remove add-on</Text>
              </Pressable>
            ) : null}
          </View>
        ))
      )}

      <BottomSheetModal
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add service add-on"
        scrollable
        maxHeight="70%"
        footer={
          <Pressable style={styles.modalClose} onPress={() => setPickerOpen(false)}>
            <Text style={styles.modalCloseText}>Cancel</Text>
          </Pressable>
        }
      >
        {isLoading ? (
          <LoadingSpinner />
        ) : availableAddons.length === 0 ? (
          <Text style={styles.empty}>All catalog add-ons already added.</Text>
        ) : (
          availableAddons.map(addon => (
            <Pressable key={addon.id} style={styles.modalItem} onPress={() => addAddon(addon.id)}>
              <Text style={styles.modalItemTitle}>{addon.name}</Text>
              <Text style={styles.modalItemSubtitle}>{formatInr(addon.defaultUnitPrice)}</Text>
            </Pressable>
          ))
        )}
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: theme.spacing(2) },
  heading: {
    fontSize: 13,
    fontWeight: "700",
    color: "#92400e",
    textTransform: "uppercase"
  },
  subheading: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  addBtn: {
    borderWidth: 1,
    borderColor: "#f59e0b",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "#fffbeb"
  },
  addBtnDisabled: { opacity: 0.6 },
  addBtnText: { fontSize: 13, fontWeight: "700", color: "#92400e" },
  empty: { fontSize: 13, color: theme.colors.textSecondary },
  card: {
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 12,
    padding: theme.spacing(2),
    backgroundColor: "#fffbeb",
    gap: theme.spacing(1)
  },
  includeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  includeLabel: { fontSize: 13, fontWeight: "600", color: theme.colors.text },
  priceRow: { flexDirection: "row", gap: 8 },
  priceField: { flex: 1 },
  lineTotal: { fontSize: 13, fontWeight: "700", color: theme.colors.text },
  removeText: { fontSize: 12, fontWeight: "700", color: theme.colors.error },
  modalItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  modalItemTitle: { fontSize: 15, fontWeight: "600", color: theme.colors.text },
  modalItemSubtitle: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 2 },
  modalClose: { marginTop: theme.spacing(2), alignItems: "center", paddingVertical: 12 },
  modalCloseText: { fontSize: 15, fontWeight: "600", color: theme.colors.primary }
});
