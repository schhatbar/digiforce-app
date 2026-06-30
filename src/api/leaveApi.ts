import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export type LeaveCountingMode = "WORKING_DAYS" | "BRIDGED_SPAN";

export interface LeaveRequestRow {
  id: string;
  requesterName?: string;
  leaveTypeCode?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  /** Alias of units for list display */
  days?: number;
  units?: number;
  workingDaysUnits?: number;
  bridgedSpanUnits?: number;
  reason?: string;
  isHalfDay?: boolean;
  halfDaySession?: "AM" | "PM";
  countingMode?: string;
  bridgedRuleApplied?: boolean;
  decisionNote?: string;
  decidedAt?: string;
  createdAt?: string;
}

export interface LeaveBalanceRow {
  id: string;
  leaveTypeCode: string;
  year?: number;
  allocated?: number;
  carriedForward?: number;
  used?: number;
  pending?: number;
  available?: number;
  policyManaged?: boolean;
  quarter?: number;
  policyNote?: string;
  canApply?: boolean;
  ineligibleReason?: string;
}

export interface LeavePreview {
  workingDaysUnits?: number;
  bridgedSpanUnits?: number;
  units?: number;
  bridgedRuleApplies?: boolean;
  countingMode?: string;
  message?: string | null;
  entitlement?: Record<string, unknown>;
}

const leaveRequestCache = new Map<string, LeaveRequestRow>();

function cacheLeaveRequests(rows: LeaveRequestRow[]): void {
  rows.forEach(row => leaveRequestCache.set(row.id, row));
}

function toApiCountingMode(mode?: LeaveCountingMode): string | undefined {
  if (!mode) return undefined;
  if (mode === "WORKING_DAYS") return "working_days";
  if (mode === "BRIDGED_SPAN") return "bridged_span";
  return undefined;
}

export function mapLeaveRequestRow(row: unknown): LeaveRequestRow {
  const r = row as Record<string, unknown>;
  const requester = r.requesterId as Record<string, unknown> | undefined;
  const requesterAlt = r.requester as Record<string, unknown> | undefined;
  const units = typeof r.units === "number" ? r.units : undefined;
  return {
    id: String(r._id ?? r.id),
    requesterName:
      requester?.name != null
        ? String(requester.name)
        : requesterAlt?.name != null
          ? String(requesterAlt.name)
          : undefined,
    leaveTypeCode: r.leaveTypeCode != null ? String(r.leaveTypeCode) : undefined,
    startDate: r.startDate != null ? String(r.startDate) : undefined,
    endDate: r.endDate != null ? String(r.endDate) : undefined,
    status: r.status != null ? String(r.status) : undefined,
    days: units,
    units,
    workingDaysUnits: typeof r.workingDaysUnits === "number" ? r.workingDaysUnits : undefined,
    bridgedSpanUnits: typeof r.bridgedSpanUnits === "number" ? r.bridgedSpanUnits : undefined,
    reason: r.reason != null ? String(r.reason) : undefined,
    isHalfDay: r.isHalfDay === true,
    halfDaySession:
      r.halfDaySession === "AM" || r.halfDaySession === "PM" ? r.halfDaySession : undefined,
    countingMode: r.countingMode != null ? String(r.countingMode) : undefined,
    bridgedRuleApplied: r.bridgedRuleApplied === true,
    decisionNote: r.decisionNote != null ? String(r.decisionNote) : undefined,
    decidedAt: r.decidedAt != null ? String(r.decidedAt) : undefined,
    createdAt: r.createdAt != null ? String(r.createdAt) : undefined
  };
}

export async function listPendingApprovals(): Promise<LeaveRequestRow[]> {
  const response = await apiClient.get("/leaves/pending-approvals");
  const data = unwrapApiData<{ leaves?: unknown[]; requests?: unknown[] }>(response.data);
  const rows = (data.leaves ?? data.requests ?? []).map(mapLeaveRequestRow);
  cacheLeaveRequests(rows);
  return rows;
}

export async function listTeamLeaveRequests(params?: {
  status?: string;
  from?: string;
  to?: string;
  requesterId?: string;
  leaveTypeCode?: string;
}): Promise<LeaveRequestRow[]> {
  const response = await apiClient.get("/leaves/requests", { params });
  const data = unwrapApiData<{ leaves?: unknown[] }>(response.data);
  const rows = (data.leaves ?? []).map(mapLeaveRequestRow);
  cacheLeaveRequests(rows);
  return rows;
}

export async function decideLeaveRequest(
  id: string,
  status: "Approved" | "Rejected",
  decisionNote?: string,
  countingMode?: LeaveCountingMode
): Promise<void> {
  await apiClient.patch(`/leaves/requests/${id}/decision`, {
    status,
    decisionNote,
    countingMode: toApiCountingMode(countingMode)
  });
}

export async function listMyLeaves(): Promise<LeaveRequestRow[]> {
  const response = await apiClient.get("/leaves/requests/mine");
  const data = unwrapApiData<{ leaves?: unknown[] }>(response.data);
  const rows = (data.leaves ?? []).map(mapLeaveRequestRow);
  cacheLeaveRequests(rows);
  return rows;
}

export async function getLeaveRequest(id: string): Promise<LeaveRequestRow | null> {
  const cached = leaveRequestCache.get(id);
  if (cached) return cached;

  const [mine, team, pending] = await Promise.all([
    listMyLeaves().catch(() => [] as LeaveRequestRow[]),
    listTeamLeaveRequests().catch(() => [] as LeaveRequestRow[]),
    listPendingApprovals().catch(() => [] as LeaveRequestRow[])
  ]);

  return [...mine, ...team, ...pending].find(row => row.id === id) ?? null;
}

export async function previewLeaveRequest(params: {
  startDate: string;
  endDate: string;
  leaveTypeCode?: string;
  isHalfDay?: boolean;
  leavePolicy?: string;
}): Promise<LeavePreview> {
  const response = await apiClient.get("/leaves/requests/preview", {
    params: {
      startDate: params.startDate,
      endDate: params.endDate,
      leaveTypeCode: params.leaveTypeCode,
      isHalfDay: params.isHalfDay ? "true" : undefined,
      leavePolicy: params.leavePolicy
    }
  });
  const data = unwrapApiData<{ preview?: LeavePreview }>(response.data);
  return data.preview ?? {};
}

export async function listLeaveBalances(year?: number): Promise<{
  balances: LeaveBalanceRow[];
  year: number;
  lateMarkPolicyNote?: string;
}> {
  const response = await apiClient.get("/leaves/balances", {
    params: year != null ? { year } : undefined
  });
  const data = unwrapApiData<{
    balances?: unknown[];
    year?: number;
    lateMarkPolicyNote?: string;
  }>(response.data);

  const balances = (data.balances ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id ?? `${r.leaveTypeCode}-${data.year ?? year ?? ""}`),
      leaveTypeCode: String(r.leaveTypeCode ?? ""),
      year: typeof r.year === "number" ? r.year : data.year,
      allocated: typeof r.allocated === "number" ? r.allocated : undefined,
      carriedForward: typeof r.carriedForward === "number" ? r.carriedForward : undefined,
      used: typeof r.used === "number" ? r.used : undefined,
      pending: typeof r.pending === "number" ? r.pending : undefined,
      available: typeof r.available === "number" ? r.available : undefined,
      policyManaged: r.policyManaged === true,
      quarter: typeof r.quarter === "number" ? r.quarter : undefined,
      policyNote: r.policyNote != null ? String(r.policyNote) : undefined,
      canApply: typeof r.canApply === "boolean" ? r.canApply : undefined,
      ineligibleReason: r.ineligibleReason != null ? String(r.ineligibleReason) : undefined
    };
  });

  return {
    balances,
    year: data.year ?? year ?? new Date().getUTCFullYear(),
    lateMarkPolicyNote: data.lateMarkPolicyNote
  };
}

export async function applyLeave(body: {
  startDate: string;
  endDate: string;
  leaveTypeCode: string;
  isHalfDay?: boolean;
  halfDaySession?: "AM" | "PM";
  reason?: string;
  leavePolicy?: string;
}): Promise<void> {
  await apiClient.post("/leaves/requests", body);
}

export async function cancelLeaveRequest(id: string): Promise<void> {
  await apiClient.patch(`/leaves/requests/${id}/cancel`);
}
