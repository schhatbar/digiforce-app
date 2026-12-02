import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppTextInput } from "@components/ui/AppTextInput";
import {
  CLIENT_SERVICE_BILLING_FREQUENCIES,
  DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY,
  billingFrequencyOptionLabel,
  normalizeClientBillingFrequency
} from "@constants/clientServiceBilling";
import {
  computeEditableLineTotal,
  formatInr,
  multilineToTerms,
  sumIncludedServices,
  termsToMultiline,
  type EditableProposalPackageLine
} from "@utils/proposalPackageLines";
import { theme } from "@theme/theme";

interface ProposalPackageLineEditorProps {
  line: EditableProposalPackageLine;
  onChange: (line: EditableProposalPackageLine) => void;
  onRemove: () => void;
  disabled?: boolean;
}

export const ProposalPackageLineEditor: React.FC<ProposalPackageLineEditorProps> = ({
  line,
  onChange,
  onRemove,
  disabled = false
}) => {
  const lineTotal = computeEditableLineTotal(line);
  const lineSum = sumIncludedServices(line.services);
  const frequency = normalizeClientBillingFrequency(
    line.billingFrequency || DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY
  );
  const includedCount = (line.services || []).filter(s => s.included !== false).length;

  const patch = (next: Partial<EditableProposalPackageLine>) =>
    onChange({ ...line, ...next });

  const patchService = (
    index: number,
    servicePatch: Partial<EditableProposalPackageLine["services"][number]>
  ) => {
    const services = (line.services || []).map((s, i) =>
      i === index ? { ...s, ...servicePatch } : s
    );
    patch({ services });
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <AppTextInput
          label="Package / pitch title"
          value={line.packageName}
          onChangeText={value => patch({ packageName: value })}
          editable={!disabled}
        />
        <View style={styles.metaRow}>
          <Text style={styles.metaChip}>
            {line.packageId ? "From catalog" : "Custom pitch"}
          </Text>
          <Text style={styles.metaText}>
            {includedCount} service{includedCount === 1 ? "" : "s"} · {formatInr(lineTotal)}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={styles.secondaryBtn}
            onPress={() => patch({ expanded: !line.expanded })}
            disabled={disabled}
          >
            <Text style={styles.secondaryBtnText}>
              {line.expanded ? "Collapse" : "Customize"}
            </Text>
          </Pressable>
          {!disabled ? (
            <Pressable style={styles.removeBtn} onPress={onRemove}>
              <Text style={styles.removeBtnText}>Remove</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {line.expanded ? (
        <View style={styles.body}>
          <AppTextInput
            label="Tagline"
            value={line.tagline}
            onChangeText={tagline => patch({ tagline })}
            editable={!disabled}
          />
          <AppTextInput
            label="Description"
            value={line.description}
            onChangeText={description => patch({ description })}
            multiline
            editable={!disabled}
          />
          <AppTextInput
            label="Terms (one per line)"
            value={termsToMultiline(line.terms)}
            onChangeText={text => patch({ terms: multilineToTerms(text) })}
            multiline
            editable={!disabled}
          />

          <View style={styles.modeRow}>
            <Pressable
              style={[styles.modeChip, line.priceMode === "lines" && styles.modeChipActive]}
              onPress={() => patch({ priceMode: "lines", packagePrice: 0 })}
              disabled={disabled}
            >
              <Text
                style={[
                  styles.modeChipText,
                  line.priceMode === "lines" && styles.modeChipTextActive
                ]}
              >
                Sum services
              </Text>
            </Pressable>
            <Pressable
              style={[styles.modeChip, line.priceMode === "bundle" && styles.modeChipActive]}
              onPress={() =>
                patch({
                  priceMode: "bundle",
                  packagePrice: line.packagePrice || lineSum
                })
              }
              disabled={disabled}
            >
              <Text
                style={[
                  styles.modeChipText,
                  line.priceMode === "bundle" && styles.modeChipTextActive
                ]}
              >
                Bundled price
              </Text>
            </Pressable>
          </View>

          {line.priceMode === "bundle" ? (
            <AppTextInput
              label="Monthly bundled price (₹)"
              value={String(line.packagePrice || 0)}
              onChangeText={value => patch({ packagePrice: Number(value) || 0 })}
              keyboardType="numeric"
              editable={!disabled}
            />
          ) : (
            <Text style={styles.autoSum}>Monthly line sum: {formatInr(lineSum)}</Text>
          )}

          <Text style={styles.freqLabel}>Billing</Text>
          <View style={styles.modeRow}>
            {CLIENT_SERVICE_BILLING_FREQUENCIES.map(f => (
              <Pressable
                key={f}
                style={[styles.modeChip, frequency === f && styles.modeChipActive]}
                onPress={() => patch({ billingFrequency: f })}
                disabled={disabled}
              >
                <Text
                  style={[
                    styles.modeChipText,
                    frequency === f && styles.modeChipTextActive
                  ]}
                >
                  {billingFrequencyOptionLabel(f)}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.autoSum}>
            {frequency === "One time"
              ? `One-time total: ${formatInr(lineTotal)}`
              : `Period total: ${formatInr(lineTotal)}`}
          </Text>

          {(line.services || []).map((service, index) => (
            <View key={`${line._key}-svc-${index}`} style={styles.serviceRow}>
              <Pressable
                style={styles.checkboxRow}
                onPress={() =>
                  patchService(index, { included: service.included === false })
                }
                disabled={disabled}
              >
                <Text style={styles.checkbox}>{service.included !== false ? "☑" : "☐"}</Text>
                <Text style={styles.serviceName}>{service.serviceName || "Service"}</Text>
              </Pressable>
              <AppTextInput
                label="Service name"
                value={service.serviceName}
                onChangeText={serviceName => patchService(index, { serviceName })}
                editable={!disabled && service.included !== false}
              />
              <AppTextInput
                label="Service description"
                value={service.description}
                onChangeText={description => patchService(index, { description })}
                multiline
                editable={!disabled && service.included !== false}
              />
              <View style={styles.serviceInputs}>
                <AppTextInput
                  label="Unit price"
                  value={String(service.unitPrice || 0)}
                  onChangeText={value =>
                    patchService(index, { unitPrice: Number(value) || 0 })
                  }
                  keyboardType="numeric"
                  editable={!disabled && service.included !== false}
                />
                <AppTextInput
                  label="Qty"
                  value={String(service.quantity || 1)}
                  onChangeText={value =>
                    patchService(index, { quantity: Number(value) || 1 })
                  }
                  keyboardType="numeric"
                  editable={!disabled && service.included !== false}
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: theme.spacing(2)
  },
  header: {
    padding: theme.spacing(2),
    backgroundColor: "#f5f3ff"
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: theme.spacing(1)
  },
  metaChip: {
    fontSize: 11,
    fontWeight: "700",
    color: "#5b21b6",
    backgroundColor: "#ede9fe",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden"
  },
  metaText: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  headerActions: {
    flexDirection: "row",
    gap: 8
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: theme.colors.surface
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.primary
  },
  removeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  removeBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.error
  },
  body: {
    padding: theme.spacing(2),
    gap: theme.spacing(2)
  },
  modeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  modeChip: {
    minWidth: "45%",
    flexGrow: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center"
  },
  modeChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: "#eef2ff"
  },
  modeChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  modeChipTextActive: {
    color: theme.colors.primary
  },
  freqLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary
  },
  autoSum: {
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  serviceRow: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing(2)
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: theme.spacing(1)
  },
  checkbox: {
    fontSize: 16
  },
  serviceName: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text,
    flex: 1
  },
  serviceInputs: {
    flexDirection: "row",
    gap: 8
  }
});
