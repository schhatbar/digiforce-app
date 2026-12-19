import { customFieldRows, customFieldsOf, customValueText } from "../customFieldFormat";
import type { CustomFieldDef } from "@api/customFieldsApi";

const f = (key: string, type: CustomFieldDef["type"], extra: Partial<CustomFieldDef> = {}): CustomFieldDef => ({ key, label: key.toUpperCase(), type, ...extra });

describe("customValueText", () => {
  it("formats each kind like the web app", () => {
    expect(customValueText(f("a", "checkbox"), true)).toBe("Yes");
    expect(customValueText(f("a", "checkbox"), false)).toBe("No");
    expect(customValueText(f("a", "multi_select"), ["Red", "Blue"])).toBe("Red, Blue");
    expect(customValueText(f("a", "money"), 1250)).toContain("1,250.00");
    expect(customValueText(f("a", "date"), "2027-03-31")).toMatch(/2027/);
    expect(customValueText(f("a", "user"), "u1", { u1: "Asha" })).toBe("Asha");
    expect(customValueText(f("a", "user"), "u2")).toBe("A team member");
    expect(customValueText(f("a", "text"), "")).toBe("");
    expect(customValueText(f("a", "text"), null)).toBe("");
  });
});

describe("customFieldRows", () => {
  it("keeps filled-in fields in order, grouped by section", () => {
    const fields = [f("region", "select"), f("po", "text", { section: "Billing" }), f("note", "text"), f("cc", "text", { section: "Billing" })];
    const groups = customFieldRows(fields, { region: "North", po: "PO-1", cc: "Plant", note: "" });
    expect(groups.map(g => [g.section, g.rows.map(r => r.key)])).toEqual([
      ["", ["region"]],
      ["Billing", ["po", "cc"]]
    ]);
    expect(customFieldRows(fields, undefined)).toEqual([]);
  });
});

describe("customFieldsOf", () => {
  it("reads only an object of values", () => {
    expect(customFieldsOf({ customFields: { a: 1 } })).toEqual({ a: 1 });
    expect(customFieldsOf({ customFields: [1] })).toBeUndefined();
    expect(customFieldsOf(null)).toBeUndefined();
  });
});
