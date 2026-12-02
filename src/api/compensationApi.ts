import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import { displayRef } from "@utils/displayValue";

export interface SalaryLine {
  code: string;
  name: string;
  category: string;
  monthlyAmount: number;
  annualAmount: number;
}

export interface EmployeeCompensation {
  id: string;
  status: string;
  ctcAnnual: number;
  effectiveFrom?: string;
  revisionReason?: string;
  structureName?: string;
  snapshot: SalaryLine[];
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value == null || typeof value !== "object") return undefined;
  return value as Record<string, unknown>;
}

function mapLine(row: unknown): SalaryLine | null {
  const r = asRecord(row);
  if (!r) return null;
  return {
    code: String(r.code ?? r.name ?? "line"),
    name: String(r.name ?? r.code ?? "Component"),
    category: String(r.category ?? ""),
    monthlyAmount: Number(r.monthlyAmount) || 0,
    annualAmount: Number(r.annualAmount) || 0
  };
}

function mapCompensation(row: unknown): EmployeeCompensation | null {
  const r = asRecord(row);
  if (!r) return null;
  const structure = r.structureTemplate;
  return {
    id: String(r._id ?? r.id ?? ""),
    status: String(r.status ?? "draft"),
    ctcAnnual: Number(r.ctcAnnual) || 0,
    effectiveFrom: r.effectiveFrom != null ? String(r.effectiveFrom) : undefined,
    revisionReason: r.revisionReason != null ? String(r.revisionReason) : undefined,
    structureName: displayRef(structure) ?? (typeof structure === "string" ? structure : undefined),
    snapshot: Array.isArray(r.snapshot)
      ? r.snapshot.map(mapLine).filter((line): line is SalaryLine => line != null)
      : []
  };
}

export async function listEmployeeCompensations(employeeId: string): Promise<EmployeeCompensation[]> {
  const response = await apiClient.get(`/hr/compensation/employees/${employeeId}`);
  const data = unwrapApiData<{ compensations?: unknown[] }>(response.data);
  return (data.compensations ?? [])
    .map(mapCompensation)
    .filter((row): row is EmployeeCompensation => row != null);
}
