import type { CustomFieldDef } from "@api/customFieldsApi";

const isBlank = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

/** A saved custom field value as words, the same way the web app shows it ("" when empty). */
export function customValueText(field: CustomFieldDef, value: unknown, people: Record<string, string> = {}): string {
  if (isBlank(value)) return "";
  if (Array.isArray(value)) return value.map(String).join(", ");
  if (field.type === "checkbox") return value === true || value === "true" ? "Yes" : "No";
  const n = Number(value);
  if (field.type === "number" && Number.isFinite(n)) return n.toLocaleString("en-IN");
  if (field.type === "money" && Number.isFinite(n)) {
    return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (field.type === "date" && /^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    const d = new Date(`${String(value)}T00:00:00`);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
  if (field.type === "user") return people[String(value)] ?? "A team member";
  return String(value);
}

/** The filled-in fields of a record, in form order, grouped by section ("" = no section). */
export function customFieldRows(
  fields: CustomFieldDef[],
  values: Record<string, unknown> | null | undefined,
  people: Record<string, string> = {}
): { section: string; rows: { key: string; label: string; text: string; type: CustomFieldDef["type"] }[] }[] {
  const saved = values && typeof values === "object" ? values : {};
  const groups: { section: string; rows: { key: string; label: string; text: string; type: CustomFieldDef["type"] }[] }[] = [];
  fields.forEach(f => {
    const text = customValueText(f, saved[f.key], people);
    if (!text) return;
    const section = f.section ?? "";
    let g = groups.find(x => x.section === section);
    if (!g) {
      g = { section, rows: [] };
      groups.push(g);
    }
    g.rows.push({ key: f.key, label: f.label, text, type: f.type });
  });
  return groups;
}

/** A record's custom field values from an API row (undefined when it has none). */
export function customFieldsOf(raw: unknown): Record<string, unknown> | undefined {
  const v = raw && typeof raw === "object" ? (raw as Record<string, unknown>).customFields : undefined;
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
}
