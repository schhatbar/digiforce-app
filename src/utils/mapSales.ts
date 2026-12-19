import type {
  LinkedClientRef,
  MeetingMode,
  SalesFollowUp,
  SalesLead,
  SalesUserRef,
  SpancoStage,
  VisitStatus
} from "@types/domain";
import { SPANCO_STAGES } from "@config/salesSpanco";
import { resolveLeadType } from "@config/salesLeadTypes";
import { normalizeMeetingPurpose } from "@constants/salesMeetingPurpose";
import { customFieldsOf } from "@utils/customFieldFormat";

type RawUserRef = {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
};

type RawClientRef = {
  _id?: string;
  id?: string;
  companyName?: string;
};

type RawLead = {
  _id?: string;
  id?: string;
  companyName?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  notes?: string;
  leadType?: string;
  stage?: string;
  status?: string;
  location?: string;
  state?: string;
  country?: string;
  productPitch?: string;
  callingFeedback?: string;
  meetingAt?: string | null;
  followUpAt?: string | null;
  bookedMeetingOverdueAt?: string | null;
  overdueBookedMeeting?: unknown;
  firstCallAt?: string | null;
  createdFromTimestamp?: string | null;
  companyWebsite?: string;
  briefSummary?: string;
  meetingOutcome?: string;
  meetingMode?: string | null;
  executiveName?: string;
  assignedUserIds?: RawUserRef[] | string[] | null;
  ownerUserId?: RawUserRef | string | null;
  executiveUserId?: RawUserRef | string | null;
  linkedClientId?: RawClientRef | string | null;
  updatedAt?: string;
};

type RawFollowUp = {
  _id?: string;
  id?: string;
  leadId?: string | { _id?: string } | null;
  clientId?: string | { _id?: string } | null;
  type?: string;
  dueAt?: string | null;
  tbroAt?: string | null;
  notes?: string;
  outcome?: string;
  completedAt?: string | null;
  assignedToUserId?: RawUserRef | string | null;
  createdBy?: RawUserRef | string | null;
  createdAt?: string;
  visitStatus?: string | null;
  meetingStartedAt?: string | null;
  meetingCompletedAt?: string | null;
  startAddress?: string;
  endAddress?: string;
  startLatitude?: number | null;
  startLongitude?: number | null;
  endLatitude?: number | null;
  endLongitude?: number | null;
  endDistanceMeters?: number | null;
  startDistanceFromOfficeMeters?: number | null;
    meetingPurpose?: string | null;
    isBookedMeeting?: boolean | null;
    manualCompleteAllowedAt?: string | null;
    completeMode?: string | null;
};

function mapOverdueBookedMeeting(raw: RawFollowUp | null | undefined): SalesFollowUp | null {
  if (raw == null || typeof raw !== "object") return null;
  try {
    return mapApiFollowUp(raw);
  } catch {
    return null;
  }
}

function mapUserRef(raw: RawUserRef | string | null | undefined): SalesUserRef | null {
  if (raw == null) return null;
  if (typeof raw === "string") {
    return { id: raw, name: raw };
  }
  const id = raw._id ?? raw.id;
  if (!id) return null;
  return {
    id: String(id),
    name: raw.name ?? raw.email ?? "User",
    email: raw.email
  };
}

function mapClientRef(raw: RawClientRef | string | null | undefined): LinkedClientRef | null {
  if (raw == null) return null;
  if (typeof raw === "string") {
    return { id: raw, companyName: "Client" };
  }
  const id = raw._id ?? raw.id;
  if (!id) return null;
  return {
    id: String(id),
    companyName: raw.companyName ?? "Client"
  };
}

function normalizeStage(stage: string | undefined): SpancoStage {
  const s = String(stage ?? "SUSPECT")
    .trim()
    .toUpperCase();
  const legacyMap: Record<string, SpancoStage> = {
    ANALYSIS: "APPROACH",
    ORDER: "ORDER_WON",
    NEW_LEAD: "SUSPECT",
    CONTACTED: "PROSPECT",
    QUALIFIED: "APPROACH",
    PROPOSAL_SENT: "NEGOTIATION",
    LOST: "ORDER_LOST"
  };
  const mapped = legacyMap[s] ?? s;
  return SPANCO_STAGES.includes(mapped as SpancoStage)
    ? (mapped as SpancoStage)
    : "SUSPECT";
}

function mapUserRefs(
  raw: RawUserRef[] | string[] | null | undefined
): SalesUserRef[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(item => mapUserRef(item))
    .filter((u): u is SalesUserRef => u != null);
}

function normalizeApiDate(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value === "string") return value;
  if (typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  return null;
}

export function mapApiLead(raw: RawLead): SalesLead {
  const id = raw._id ?? raw.id;
  if (!id) {
    throw new Error("Incomplete lead from API");
  }

  const companyName = String(raw.companyName ?? "").trim() || "Unnamed company";

  return {
    customFields: customFieldsOf(raw),
    id: String(id),
    companyName,
    contactName: raw.contactName ?? "",
    email: raw.email ?? "",
    phone: raw.phone ?? "",
    notes: raw.notes ?? "",
    leadType: resolveLeadType(raw.leadType),
    stage: normalizeStage(raw.stage),
    status: raw.status ?? "open",
    location: raw.location ?? "",
    state: raw.state ?? "",
    country: raw.country ?? "",
    productPitch: raw.productPitch ?? "",
    callingFeedback: raw.callingFeedback ?? "",
    meetingAt: normalizeApiDate(raw.meetingAt),
    followUpAt: normalizeApiDate(raw.followUpAt),
    bookedMeetingOverdueAt: normalizeApiDate(raw.bookedMeetingOverdueAt),
    overdueBookedMeeting: mapOverdueBookedMeeting(
      raw.overdueBookedMeeting as RawFollowUp | null | undefined
    ),
    firstCallAt: normalizeApiDate(raw.firstCallAt),
    createdFromTimestamp: raw.createdFromTimestamp ?? null,
    companyWebsite: raw.companyWebsite ?? "",
    briefSummary: raw.briefSummary ?? "",
    meetingOutcome: raw.meetingOutcome ?? "",
    meetingMode:
      raw.meetingMode === "in_person" || raw.meetingMode === "online"
        ? (raw.meetingMode as MeetingMode)
        : null,
    owner: mapUserRef(raw.ownerUserId),
    executive: mapUserRef(raw.executiveUserId),
    assignees: mapUserRefs(raw.assignedUserIds),
    executiveName: raw.executiveName ?? "",
    linkedClient: mapClientRef(raw.linkedClientId),
    updatedAt: raw.updatedAt
  };
}

function refId(raw: string | { _id?: string; id?: string } | null | undefined): string | null {
  if (raw == null) return null;
  if (typeof raw === "string") return raw;
  const id = raw._id ?? raw.id;
  return id != null ? String(id) : null;
}

export function mapApiFollowUp(raw: RawFollowUp): SalesFollowUp {
  const id = raw._id ?? raw.id;
  if (!id) {
    throw new Error("Incomplete follow-up from API");
  }

  return {
    id: String(id),
    leadId: refId(raw.leadId),
    clientId: refId(raw.clientId),
    type: (raw.type ?? "other") as SalesFollowUp["type"],
    dueAt: raw.dueAt ?? null,
    tbroAt: raw.tbroAt ?? null,
    notes: raw.notes ?? "",
    outcome: (raw.outcome ?? "scheduled") as SalesFollowUp["outcome"],
    completedAt: raw.completedAt ?? null,
    assignedTo: mapUserRef(raw.assignedToUserId),
    createdBy: mapUserRef(raw.createdBy),
    createdAt: raw.createdAt,
    visitStatus: (raw.visitStatus as VisitStatus | null) ?? null,
    meetingStartedAt: raw.meetingStartedAt ?? null,
    meetingCompletedAt: raw.meetingCompletedAt ?? null,
    startAddress: raw.startAddress ?? "",
    endAddress: raw.endAddress ?? "",
    startLatitude: raw.startLatitude ?? null,
    startLongitude: raw.startLongitude ?? null,
    endLatitude: raw.endLatitude ?? null,
    endLongitude: raw.endLongitude ?? null,
    endDistanceMeters: raw.endDistanceMeters ?? null,
    startDistanceFromOfficeMeters: raw.startDistanceFromOfficeMeters ?? null,
    meetingPurpose: normalizeMeetingPurpose(raw.meetingPurpose) ?? raw.meetingPurpose ?? null,
    isBookedMeeting: Boolean(raw.isBookedMeeting),
    manualCompleteAllowedAt: normalizeApiDate(raw.manualCompleteAllowedAt),
    completeMode: raw.completeMode === "manual" || raw.completeMode === "gps" ? raw.completeMode : null
  };
}

export function formatAssigneesDisplay(lead: SalesLead): string {
  if (lead.assignees != null && lead.assignees.length > 0) {
    return lead.assignees.map(a => a.name).join(", ");
  }
  return formatExecutiveDisplay(lead);
}

export function formatExecutiveDisplay(lead: SalesLead): string {
  if (lead.executive?.name) return lead.executive.name;
  if (lead.executiveName?.trim()) return lead.executiveName.trim();
  return "—";
}
