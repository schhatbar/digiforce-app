import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

/**
 * The company's own fields (custom fields) for one record type, from `/api/custom-fields`.
 * Read-only in the app: values are shown on detail screens, edited on the web.
 * Private fields the person may not see are never sent by the server.
 */

export type CustomFieldType =
  | "text"
  | "long_text"
  | "number"
  | "money"
  | "date"
  | "select"
  | "multi_select"
  | "checkbox"
  | "user"
  | "email"
  | "phone"
  | "url";

export interface CustomFieldDef {
  key: string;
  label: string;
  type: CustomFieldType;
  options?: string[];
  section?: string;
  hint?: string;
  private?: boolean;
}

/** Record types the app shows custom fields for (keys as the server names them). */
export type CustomFieldEntity =
  | "lead"
  | "client"
  | "task"
  | "employee"
  | "product"
  | "quotation"
  | "sales_order"
  | "candidate"
  | "job";

export async function listCustomFields(entity: CustomFieldEntity): Promise<CustomFieldDef[]> {
  const response = await apiClient.get("/custom-fields", { params: { entity } });
  const data = unwrapApiData<{ fields?: Record<string, unknown[]> | unknown[] }>(response.data);
  const raw = Array.isArray(data.fields) ? data.fields : (data.fields?.[entity] ?? []);
  return (raw as Record<string, unknown>[])
    .filter(f => f && f.key && f.label && f.isActive !== false)
    .map(f => ({
      key: String(f.key),
      label: String(f.label),
      type: String(f.type ?? "text") as CustomFieldType,
      options: Array.isArray(f.options) ? f.options.map(String) : undefined,
      section: f.section ? String(f.section) : undefined,
      hint: f.hint ? String(f.hint) : undefined,
      private: Boolean(f.private)
    }));
}
