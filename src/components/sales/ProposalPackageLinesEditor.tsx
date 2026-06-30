import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import {
  catalogMaps,
  listServicePackages,
  listServices
} from "@api/catalogApi";
import { BottomSheetModal } from "@components/ui/BottomSheetModal";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ProposalPackageLineEditor } from "@components/sales/ProposalPackageLineEditor";
import {
  catalogPackageToEditableLine,
  catalogServiceToEditableLine,
  computeEditableProposalTotals,
  enrichProposalLinesWithPackageCatalog,
  enrichProposalLinesWithServiceDescriptions,
  formatInr,
  type EditableProposalPackageLine
} from "@utils/proposalPackageLines";
import type { EditableProposalAddonLine } from "@utils/proposalAddonLines";
import { theme } from "@theme/theme";

interface ProposalPackageLinesEditorProps {
  value: EditableProposalPackageLine[];
  onChange: (lines: EditableProposalPackageLine[]) => void;
  includeGst: boolean;
  addonLines?: EditableProposalAddonLine[];
  disabled?: boolean;
}

export const ProposalPackageLinesEditor: React.FC<ProposalPackageLinesEditorProps> = ({
  value,
  onChange,
  includeGst,
  addonLines = [],
  disabled = false
}) => {
  const [pickerOpen, setPickerOpen] = useState<"package" | "service" | null>(null);

  const { data: packages = [], isLoading: packagesLoading } = useQuery({
    queryKey: ["catalog", "service-packages"],
    queryFn: listServicePackages
  });

  const { data: services = [], isLoading: servicesLoading } = useQuery({
    queryKey: ["catalog", "services"],
    queryFn: listServices
  });

  const activePackages = useMemo(
    () => packages.filter(p => p.isActive !== false),
    [packages]
  );
  const activeServices = useMemo(
    () => services.filter(s => s.isActive !== false),
    [services]
  );

  const { serviceById, packageById } = useMemo(
    () => catalogMaps(activeServices, activePackages),
    [activeServices, activePackages]
  );

  useEffect(() => {
    if (packagesLoading || servicesLoading || disabled) return;
    let next = enrichProposalLinesWithServiceDescriptions(value, serviceById);
    next = enrichProposalLinesWithPackageCatalog(next, packageById);
    if (next !== value) onChange(next);
  }, [packagesLoading, servicesLoading, serviceById, packageById, disabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedPackageIds = new Set(
    value.map(l => String(l.packageId)).filter(Boolean)
  );
  const availablePackages = activePackages.filter(p => !selectedPackageIds.has(p.id));

  const totals = computeEditableProposalTotals(value, includeGst, addonLines);

  const addPackage = (packageId: string) => {
    const pkg = activePackages.find(p => p.id === packageId);
    if (!pkg) return;
    onChange([...value, catalogPackageToEditableLine(pkg, serviceById)]);
    setPickerOpen(null);
  };

  const addService = (serviceId: string) => {
    const svc = activeServices.find(s => s.id === serviceId);
    if (!svc) return;
    onChange([...value, catalogServiceToEditableLine(svc)]);
    setPickerOpen(null);
  };

  const updateLine = (index: number, nextLine: EditableProposalPackageLine) => {
    onChange(value.map((line, i) => (i === index ? nextLine : line)));
  };

  const removeLine = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.summary}>
        <View>
          <Text style={styles.heading}>Services & pricing</Text>
          <Text style={styles.subheading}>
            Add packages or individual services, then customize lines and prices.
          </Text>
        </View>
        <View style={styles.totalsBox}>
          <Text style={styles.totalsLabel}>Total</Text>
          <Text style={styles.totalsValue}>{formatInr(totals.total)}</Text>
          {includeGst ? (
            <Text style={styles.totalsMeta}>
              Subtotal {formatInr(totals.subtotal)} + GST {formatInr(totals.tax)}
            </Text>
          ) : null}
        </View>
      </View>

      {!disabled ? (
        <View style={styles.addRow}>
          <Pressable style={styles.addBtn} onPress={() => setPickerOpen("package")}>
            <Text style={styles.addBtnText}>+ Package</Text>
          </Pressable>
          <Pressable style={styles.addBtn} onPress={() => setPickerOpen("service")}>
            <Text style={styles.addBtnText}>+ Service</Text>
          </Pressable>
        </View>
      ) : null}

      {value.length === 0 ? (
        <Text style={styles.empty}>No packages added yet.</Text>
      ) : (
        value.map((line, index) => (
          <ProposalPackageLineEditor
            key={line._key}
            line={line}
            onChange={next => updateLine(index, next)}
            onRemove={() => removeLine(index)}
            disabled={disabled}
          />
        ))
      )}

      <PickerModal
        visible={pickerOpen === "package"}
        title="Add package"
        loading={packagesLoading}
        items={availablePackages.map(p => ({
          id: p.id,
          title: p.name,
          subtitle: formatInr(p.packagePrice || p.suggestedMonthlyTotal)
        }))}
        onClose={() => setPickerOpen(null)}
        onSelect={addPackage}
        emptyMessage="No packages available"
      />

      <PickerModal
        visible={pickerOpen === "service"}
        title="Add service"
        loading={servicesLoading}
        items={activeServices.map(s => ({
          id: s.id,
          title: s.name,
          subtitle: formatInr(s.defaultMonthlyPrice)
        }))}
        onClose={() => setPickerOpen(null)}
        onSelect={addService}
        emptyMessage="No services available"
      />
    </View>
  );
};

function PickerModal({
  visible,
  title,
  loading,
  items,
  onClose,
  onSelect,
  emptyMessage
}: {
  visible: boolean;
  title: string;
  loading: boolean;
  items: Array<{ id: string; title: string; subtitle?: string }>;
  onClose: () => void;
  onSelect: (id: string) => void;
  emptyMessage: string;
}) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={title}
      scrollable
      maxHeight="70%"
      footer={
        <Pressable style={styles.modalClose} onPress={onClose}>
          <Text style={styles.modalCloseText}>Cancel</Text>
        </Pressable>
      }
    >
      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <Text style={styles.empty}>{emptyMessage}</Text>
      ) : (
        items.map(item => (
          <Pressable key={item.id} style={styles.modalItem} onPress={() => onSelect(item.id)}>
            <Text style={styles.modalItemTitle}>{item.title}</Text>
            {item.subtitle ? (
              <Text style={styles.modalItemSubtitle}>{item.subtitle}</Text>
            ) : null}
          </Pressable>
        ))
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: theme.spacing(2)
  },
  summary: {
    gap: theme.spacing(2)
  },
  heading: {
    fontSize: 13,
    fontWeight: "700",
    color: "#5b21b6",
    textTransform: "uppercase"
  },
  subheading: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4
  },
  totalsBox: {
    alignSelf: "flex-start",
    backgroundColor: "#ede9fe",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  totalsLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#5b21b6"
  },
  totalsValue: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.text
  },
  totalsMeta: {
    fontSize: 11,
    color: theme.colors.textSecondary
  },
  addRow: {
    flexDirection: "row",
    gap: 8
  },
  addBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "#eef2ff"
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.primary
  },
  empty: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    paddingVertical: theme.spacing(2)
  },
  modalItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  modalItemTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.colors.text
  },
  modalItemSubtitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  modalClose: {
    marginTop: theme.spacing(2),
    alignItems: "center",
    paddingVertical: 12
  },
  modalCloseText: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.colors.primary
  }
});
