import type { Application, ApplicationStage, Candidate, Job, Tag, User } from "@types/domain";
import { displayRef } from "@utils/displayValue";

type RawUser = {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
};

type RawApplication = {
  _id?: string;
  id?: string;
  code?: string;
  status?: string;
  stage?: string;
  priority?: string;
  tags?: Array<{ _id?: string; label?: string; color?: string }>;
  candidateId?: Record<string, unknown>;
  candidate?: Record<string, unknown>;
  jobId?: Record<string, unknown>;
  job?: Record<string, unknown>;
  ownerId?: RawUser | string | null;
  owner?: RawUser | null;
  createdAt?: string;
  updatedAt?: string;
  lastActivityAt?: string | null;
};

function mapUser(raw: RawUser | string | null | undefined): User | null {
  if (raw == null) return null;
  if (typeof raw === "string") return { id: raw, name: raw, email: "", role: "HR" };
  const id = raw._id ?? raw.id;
  if (!id) return null;
  return {
    id: String(id),
    name: raw.name ?? raw.email ?? "User",
    email: raw.email ?? "",
    role: "HR"
  };
}

function mapCandidate(raw: Record<string, unknown> | undefined): Candidate {
  const id = raw?._id ?? raw?.id;
  return {
    id: String(id ?? ""),
    name: String(raw?.name ?? "Candidate"),
    email: String(raw?.email ?? ""),
    phone: raw?.phone != null ? String(raw.phone) : null,
    location: raw?.location != null ? String(raw.location) : null,
    yearsOfExperience:
      typeof raw?.yearsOfExperience === "number" ? raw.yearsOfExperience : null,
    currentCompany: raw?.currentCompany != null ? String(raw.currentCompany) : null,
    resumeUrl: raw?.resumeUrl != null ? String(raw.resumeUrl) : null,
    avatarUrl: raw?.avatarUrl != null ? String(raw.avatarUrl) : null
  };
}

function mapJob(raw: Record<string, unknown> | undefined): Job {
  const id = raw?._id ?? raw?.id;
  return {
    id: String(id ?? ""),
    title: String(raw?.title ?? "Job"),
    department: displayRef(raw?.department) ?? "",
    location: raw?.location != null ? String(raw.location) : null
  };
}

const STAGE_MAP: Record<string, ApplicationStage> = {
  New: "New",
  Screening: "Screening",
  Interview: "Interview",
  Offer: "Offer",
  Hired: "Hired",
  Rejected: "Rejected"
};

export function mapApiApplication(raw: RawApplication): Application {
  const id = raw._id ?? raw.id ?? raw.code;
  const candidateRaw = (raw.candidate ?? raw.candidateId) as Record<string, unknown> | undefined;
  const jobRaw = (raw.job ?? raw.jobId) as Record<string, unknown> | undefined;
  const stageKey = String(raw.stage ?? raw.status ?? "New");
  const stage = STAGE_MAP[stageKey] ?? "New";

  const tags: Tag[] = (raw.tags ?? []).map(t => ({
    id: String(t._id ?? t.label),
    label: String(t.label ?? ""),
    color: t.color ?? null
  }));

  return {
    id: String(id),
    candidate: mapCandidate(candidateRaw),
    job: mapJob(jobRaw),
    stage,
    status: raw.status === "Closed" ? "Closed" : raw.status === "InReview" ? "InReview" : "Open",
    priority: (raw.priority as Application["priority"]) ?? "Medium",
    tags,
    owner: mapUser(raw.owner ?? raw.ownerId),
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    lastActivityAt: raw.lastActivityAt ?? null
  };
}
