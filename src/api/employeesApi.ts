import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import { displayRef } from "@utils/displayValue";
import { customFieldsOf } from "@utils/customFieldFormat";

export interface EmployeeRow {
  id: string;
  name: string;
  email?: string;
  designation?: string;
  department?: string;
  status?: string;
  employeeCode?: string;
}

export interface EmployeeEducation {
  degree?: string;
  institution?: string;
  specialization?: string;
  graduationYear?: string;
  score?: string;
}

export interface EmployeeDetail {
  /** The company's own fields (custom fields): { key: value }. Shown read-only. */
  customFields?: Record<string, unknown>;
  id: string;
  fullName: string;
  employeeCode?: string;
  status?: string;
  isActive: boolean;
  workEmail?: string;
  personalEmail?: string;
  phone?: string;
  dob?: string;
  gender?: string;
  location?: string;
  department?: string;
  address?: string;
  designation?: string;
  shiftLabel?: string;
  managerName?: string;
  employmentType?: string;
  joiningDate?: string;
  probationEndDate?: string;
  confirmationDate?: string;
  portalUser?: string;
  governmentIds: {
    pan?: string;
    aadhaar?: string;
    passport?: string;
    uan?: string;
    pfNumber?: string;
  };
  bankDetails: {
    accountHolderName?: string;
    accountNumber?: string;
    ifscCode?: string;
    bankName?: string;
  };
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  education: EmployeeEducation[];
  notes?: string;
}

export interface ChartEmployee {
  id: string;
  fullName: string;
  employeeCode?: string;
  department?: string;
  designationId?: string;
  designationName?: string;
  managerName?: string;
  status?: string;
  isActive: boolean;
}

export interface HierarchyRef {
  id: string;
  name: string;
  code?: string;
  canBeHierarchyRoot?: boolean;
}

export interface DesignationHierarchyNode {
  id: string;
  isRoot: boolean;
  order: number;
  designation: HierarchyRef;
  level?: HierarchyRef;
  parentDesignations: HierarchyRef[];
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value == null || typeof value !== "object") return undefined;
  return value as Record<string, unknown>;
}

function text(value: unknown): string | undefined {
  if (value == null) return undefined;
  const trimmed = String(value).trim();
  return trimmed !== "" ? trimmed : undefined;
}

function refId(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (typeof value === "string" || typeof value === "number") {
    const id = String(value).trim();
    return id !== "" ? id : undefined;
  }
  const record = asRecord(value);
  const id = record?._id ?? record?.id;
  return id != null ? String(id) : undefined;
}

function mapHierarchyRef(value: unknown): HierarchyRef | undefined {
  const record = asRecord(value);
  const id = refId(value);
  if (!record || !id) return undefined;
  return {
    id,
    name: displayRef(record) ?? "Unknown",
    code: text(record.code),
    canBeHierarchyRoot: record.canBeHierarchyRoot === true
  };
}

function mapEmployeeRow(row: unknown): EmployeeRow {
  const r = asRecord(row) ?? {};
  const user = asRecord(r.user ?? r.userId);
  return {
    id: String(r._id ?? r.id ?? ""),
    name: text(r.fullName) ?? text(user?.name) ?? text(r.name) ?? "Employee",
    email: text(r.workEmail) ?? text(user?.email),
    designation: displayRef(r.designation ?? r.designationId),
    department: text(r.department) ?? displayRef(r.departmentId),
    status: text(r.status),
    employeeCode: text(r.employeeCode)
  };
}

function mapShiftLabel(shift: unknown): string | undefined {
  const record = asRecord(shift);
  if (!record) return displayRef(shift);
  const name = displayRef(record);
  const start = text(record.startTime);
  const end = text(record.endTime);
  if (name && start && end) return `${name} (${start}–${end})`;
  return name;
}

function mapEducation(value: unknown): EmployeeEducation[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(row => {
      const r = asRecord(row);
      if (!r) return null;
      const item: EmployeeEducation = {
        degree: text(r.degree),
        institution: text(r.institution),
        specialization: text(r.specialization),
        graduationYear: r.graduationYear != null ? text(r.graduationYear) : undefined,
        score: text(r.score)
      };
      const hasValue = Object.values(item).some(Boolean);
      return hasValue ? item : null;
    })
    .filter((row): row is EmployeeEducation => row != null);
}

function mapIdBag(value: unknown): EmployeeDetail["governmentIds"] {
  const r = asRecord(value) ?? {};
  return {
    pan: text(r.pan),
    aadhaar: text(r.aadhaar),
    passport: text(r.passport),
    uan: text(r.uan),
    pfNumber: text(r.pfNumber)
  };
}

function mapBank(value: unknown): EmployeeDetail["bankDetails"] {
  const r = asRecord(value) ?? {};
  return {
    accountHolderName: text(r.accountHolderName),
    accountNumber: text(r.accountNumber),
    ifscCode: text(r.ifscCode),
    bankName: text(r.bankName)
  };
}

export function mapEmployeeDetail(row: unknown): EmployeeDetail {
  const r = asRecord(row) ?? {};
  const user = asRecord(r.user ?? r.userId);
  const manager = asRecord(r.manager);
  const portalName = text(user?.name);
  const portalEmail = text(user?.email);
  const portalUser =
    portalName && portalEmail ? `${portalName} · ${portalEmail}` : portalName ?? portalEmail;
  return {
    customFields: customFieldsOf(r),
    id: String(r._id ?? r.id ?? ""),
    fullName: text(r.fullName) ?? text(user?.name) ?? text(r.name) ?? "Employee",
    employeeCode: text(r.employeeCode),
    status: text(r.status),
    isActive: r.isActive !== false,
    workEmail: text(r.workEmail) ?? text(user?.email),
    personalEmail: text(r.personalEmail),
    phone: text(r.phone),
    dob: text(r.dob),
    gender: text(r.gender),
    location: text(r.location),
    department: text(r.department),
    address: text(r.address),
    designation: displayRef(r.designation ?? r.designationId),
    shiftLabel: mapShiftLabel(r.shift),
    managerName: manager
      ? [text(manager.fullName), text(manager.employeeCode)].filter(Boolean).join(" · ") || undefined
      : displayRef(r.manager),
    employmentType: text(r.employmentType),
    joiningDate: text(r.joiningDate),
    probationEndDate: text(r.probationEndDate),
    confirmationDate: text(r.confirmationDate),
    portalUser,
    governmentIds: mapIdBag(r.governmentIds),
    bankDetails: mapBank(r.bankDetails),
    emergencyContactName: text(r.emergencyContactName),
    emergencyContactPhone: text(r.emergencyContactPhone),
    education: mapEducation(r.educationDetails),
    notes: text(r.notes)
  };
}

export function mapChartEmployee(row: unknown): ChartEmployee {
  const r = asRecord(row) ?? {};
  const designation = asRecord(r.designation);
  const manager = asRecord(r.manager);
  return {
    id: String(r._id ?? r.id ?? ""),
    fullName: text(r.fullName) ?? "Employee",
    employeeCode: text(r.employeeCode),
    department: text(r.department),
    designationId: designation ? refId(designation) : refId(r.designation),
    designationName: displayRef(r.designation),
    managerName: text(manager?.fullName) ?? displayRef(r.manager),
    status: text(r.status),
    isActive: r.isActive !== false
  };
}

function mapHierarchyNode(row: unknown): DesignationHierarchyNode | null {
  const r = asRecord(row);
  if (!r) return null;
  const designation = mapHierarchyRef(r.designation);
  if (!designation) return null;
  const parents = Array.isArray(r.parentDesignations)
    ? r.parentDesignations.map(mapHierarchyRef).filter((item): item is HierarchyRef => item != null)
    : [];
  const legacyParent = mapHierarchyRef(r.parentDesignation);
  const parentDesignations =
    parents.length > 0 ? parents : legacyParent && !r.isRoot ? [legacyParent] : [];
  return {
    id: String(r._id ?? r.id ?? designation.id),
    isRoot: r.isRoot === true,
    order: Number(r.order) || 0,
    designation,
    level: mapHierarchyRef(r.level),
    parentDesignations
  };
}

export async function listEmployees(params?: { search?: string; status?: string }): Promise<EmployeeRow[]> {
  const response = await apiClient.get("/employees", { params });
  const data = unwrapApiData<{ employees?: unknown[] }>(response.data);
  return (data.employees ?? []).map(mapEmployeeRow);
}

export async function listChartEmployees(): Promise<ChartEmployee[]> {
  const response = await apiClient.get("/employees", { params: { status: "employed" } });
  const data = unwrapApiData<{ employees?: unknown[] }>(response.data);
  return (data.employees ?? []).map(mapChartEmployee);
}

export async function getEmployee(id: string): Promise<EmployeeDetail> {
  const response = await apiClient.get(`/employees/${id}`);
  const data = unwrapApiData<{ employee?: unknown }>(response.data);
  return mapEmployeeDetail(data.employee);
}

export async function getDesignationTree(): Promise<DesignationHierarchyNode[]> {
  const response = await apiClient.get("/employees/hierarchy/tree");
  const data = unwrapApiData<{ nodes?: unknown[] }>(response.data);
  return (data.nodes ?? [])
    .map(mapHierarchyNode)
    .filter((node): node is DesignationHierarchyNode => node != null);
}
