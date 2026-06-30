import { formatInr, roundProposalMoney } from "@utils/proposalPackageLines";

export const PRICING_UNITS = [
  { value: "month", label: "Per month" },
  { value: "year", label: "Per year" },
  { value: "once", label: "One-time" },
  { value: "hour", label: "Per hour" },
  { value: "day", label: "Per day" }
] as const;

export interface EditableProposalAddonLine {
  _key: string;
  addonId: string;
  name: string;
  description: string;
  unitPrice: number;
  quantity: number;
  pricingUnit: string;
  included: boolean;
}

export function newProposalAddonKey(): string {
  return `pa-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function pricingUnitLabel(unit?: string): string {
  const match = PRICING_UNITS.find(u => u.value === unit);
  return match?.label ?? unit ?? "Per month";
}

export function sumIncludedAddons(addonLines: EditableProposalAddonLine[]): number {
  return (addonLines ?? [])
    .filter(a => a && a.included !== false)
    .reduce((sum, a) => sum + (Number(a.unitPrice) || 0) * (Number(a.quantity) || 1), 0);
}

export function getAddonLineTotal(addon: EditableProposalAddonLine | null | undefined): number {
  if (addon == null || addon.included === false) return 0;
  return (Number(addon.unitPrice) || 0) * (Number(addon.quantity) || 1);
}

export function catalogAddonToEditableLine(addon: {
  id?: string;
  _id?: string;
  name?: string;
  description?: string;
  defaultUnitPrice?: number;
  pricingUnit?: string;
}): EditableProposalAddonLine {
  return {
    _key: newProposalAddonKey(),
    addonId: addon?.id != null ? String(addon.id) : addon?._id != null ? String(addon._id) : "",
    name: addon?.name ?? "Add-on",
    description: addon?.description != null ? String(addon.description).trim() : "",
    unitPrice: Number(addon?.defaultUnitPrice ?? 0),
    quantity: 1,
    pricingUnit: addon?.pricingUnit ?? "month",
    included: true
  };
}

export function savedAddonLinesToEditable(
  savedLines: Array<{
    addonId?: string;
    name?: string;
    description?: string;
    unitPrice?: number;
    quantity?: number;
    pricingUnit?: string;
    included?: boolean;
  }>
): EditableProposalAddonLine[] {
  return (savedLines ?? []).map(line => ({
    _key: newProposalAddonKey(),
    addonId: line?.addonId != null ? String(line.addonId) : "",
    name: line?.name ?? "",
    description: line?.description != null ? String(line.description).trim() : "",
    unitPrice: Number(line?.unitPrice ?? 0),
    quantity: Number(line?.quantity ?? 1),
    pricingUnit: line?.pricingUnit ?? "month",
    included: line?.included !== false
  }));
}

export function editableAddonLinesToApiPayload(lines: EditableProposalAddonLine[]): Array<{
  addonId?: string;
  name: string;
  description: string;
  unitPrice: number;
  quantity: number;
  pricingUnit: string;
  included: boolean;
}> {
  return (lines ?? [])
    .map(line => {
      if (!String(line?.name ?? "").trim()) return null;
      return {
        ...(line.addonId ? { addonId: line.addonId } : {}),
        name: String(line.name).trim(),
        description: line.description != null ? String(line.description).trim() : "",
        unitPrice: Number(line.unitPrice) || 0,
        quantity: Math.max(1, Number(line.quantity) || 1),
        pricingUnit: line.pricingUnit || "month",
        included: line.included !== false
      };
    })
    .filter((line): line is NonNullable<typeof line> => line != null);
}

export function formatAddonPrice(addon: EditableProposalAddonLine): string {
  const total = getAddonLineTotal(addon);
  const qty = Number(addon?.quantity) || 1;
  const unitLabel = pricingUnitLabel(addon?.pricingUnit).toLowerCase();
  if (total <= 0) return unitLabel;
  if (qty > 1) {
    return `${formatInr(total)} (${formatInr(addon.unitPrice)} × ${qty}, ${unitLabel})`;
  }
  return `${formatInr(total)} / ${unitLabel}`;
}

export function enrichProposalAddonLinesFromCatalog(
  lines: EditableProposalAddonLine[],
  addonById: Map<string, Record<string, unknown>>
): EditableProposalAddonLine[] {
  if (!addonById.size || !lines?.length) return lines;

  let changed = false;
  const next = lines.map(line => {
    if (!line?.addonId) return line;
    const addon = addonById.get(String(line.addonId));
    if (!addon) return line;

    const patch: Partial<EditableProposalAddonLine> = {};
    if (!line.name && addon.name) patch.name = String(addon.name);
    if (!line.description && addon.description) {
      patch.description = String(addon.description).trim();
    }
    if (!line.unitPrice && addon.defaultUnitPrice != null) {
      patch.unitPrice = Number(addon.defaultUnitPrice);
    }
    if (!line.pricingUnit && addon.pricingUnit) {
      patch.pricingUnit = String(addon.pricingUnit);
    }

    if (Object.keys(patch).length === 0) return line;
    changed = true;
    return { ...line, ...patch };
  });

  return changed ? next : lines;
}

export function computeAddonSubtotal(addonLines: EditableProposalAddonLine[]): number {
  return roundProposalMoney(sumIncludedAddons(addonLines));
}
