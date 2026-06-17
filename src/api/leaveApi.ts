import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface LeaveRequestRow {
  id: string;
  requesterName?: string;
  leaveTypeCode?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  days?: number;
}

export async function listPendingApprovals(): Promise<LeaveRequestRow[]> {
  const response = await apiClient.get("/leaves/pending-approvals");
  const data = unwrapApiData<{ leaves?: unknown[]; requests?: unknown[] }>(response.data);
  const rows = data.leaves ?? data.requests ?? [];
  return rows.map(row => {
    const r = row as Record<string, unknown>;
    const requester = r.requesterId as Record<string, unknown> | undefined;
    return {
      id: String(r._id ?? r.id),
      requesterName: requester?.name != null ? String(requester.name) : undefined,
      leaveTypeCode: r.leaveTypeCode != null ? String(r.leaveTypeCode) : undefined,
      startDate: r.startDate != null ? String(r.startDate) : undefined,
      endDate: r.endDate != null ? String(r.endDate) : undefined,
      status: r.status != null ? String(r.status) : undefined,
      days: typeof r.days === "number" ? r.days : undefined
    };
  });
}

export async function listTeamLeaveRequests(params?: {
  status?: string;
  from?: string;
  to?: string;
}): Promise<LeaveRequestRow[]> {
  const response = await apiClient.get("/leaves/requests", { params });
  const data = unwrapApiData<{ leaves?: unknown[] }>(response.data);
  return (data.leaves ?? []).map(row => {
    const r = row as Record<string, unknown>;
    const requester = r.requesterId as Record<string, unknown> | undefined;
    return {
      id: String(r._id ?? r.id),
      requesterName: requester?.name != null ? String(requester.name) : undefined,
      leaveTypeCode: r.leaveTypeCode != null ? String(r.leaveTypeCode) : undefined,
      startDate: r.startDate != null ? String(r.startDate) : undefined,
      endDate: r.endDate != null ? String(r.endDate) : undefined,
      status: r.status != null ? String(r.status) : undefined,
      days: typeof r.days === "number" ? r.days : undefined
    };
  });
}

export async function decideLeaveRequest(
  id: string,
  status: "Approved" | "Rejected",
  decisionNote?: string
): Promise<void> {
  await apiClient.patch(`/leaves/requests/${id}/decision`, { status, decisionNote });
}

export async function listMyLeaves(): Promise<LeaveRequestRow[]> {
  const response = await apiClient.get("/leaves/requests/mine");
  const data = unwrapApiData<{ leaves?: unknown[] }>(response.data);
  return (data.leaves ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      leaveTypeCode: r.leaveTypeCode != null ? String(r.leaveTypeCode) : undefined,
      startDate: r.startDate != null ? String(r.startDate) : undefined,
      endDate: r.endDate != null ? String(r.endDate) : undefined,
      status: r.status != null ? String(r.status) : undefined,
      days: typeof r.days === "number" ? r.days : undefined
    };
  });
}

export async function applyLeave(body: {
  startDate: string;
  endDate: string;
  leaveTypeCode: string;
  isHalfDay?: boolean;
  reason?: string;
}): Promise<void> {
  await apiClient.post("/leaves/requests", body);
}

export async function cancelLeaveRequest(id: string): Promise<void> {
  await apiClient.patch(`/leaves/requests/${id}/cancel`);
}
