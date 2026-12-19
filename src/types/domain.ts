export type Role = "HR" | "Recruiter" | "HiringManager" | "Admin" | "admin" | "superadmin" | "client_user";

export interface RbacRole {
  id?: string;
  name?: string;
  code?: string;
  isActive?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  roles?: RbacRole[];
  avatarUrl?: string | null;
  permissions?: string[];
}

export type ApplicationStage =
  | "New"
  | "Screening"
  | "Interview"
  | "Offer"
  | "Hired"
  | "Rejected";

export interface Tag {
  id: string;
  label: string;
  color?: string | null;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location?: string | null;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  location?: string | null;
  yearsOfExperience?: number | null;
  currentCompany?: string | null;
  resumeUrl?: string | null;
  avatarUrl?: string | null;
}

export interface Application {
  id: string;
  candidate: Candidate;
  job: Job;
  stage: ApplicationStage;
  status: "Open" | "InReview" | "Closed";
  priority?: "Low" | "Medium" | "High";
  tags: Tag[];
  owner?: User | null;
  createdAt: string;
  updatedAt: string;
  lastActivityAt?: string | null;
}

export interface Comment {
  id: string;
  applicationId: string;
  author: User;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export type SpancoStage =
  | "SUSPECT"
  | "PROSPECT"
  | "APPROACH"
  | "NEGOTIATION"
  | "CLOSURE"
  | "ORDER_WON"
  | "ORDER_LOST";

/** Lead category — sync with config/salesLeadTypes.ts and backend constants. */
export type LeadType = "call" | "meeting";

export type MeetingMode = "in_person" | "online";

export type FollowUpType = "call" | "meeting" | "online_meeting" | "other" | "feedback" | "tbro";

export type FollowUpOutcome =
  | "scheduled"
  | "completed"
  | "cancelled"
  | "no_answer"
  | "other";

export type VisitStatus = "not_started" | "in_meeting" | "completed_on_site";

export interface SalesUserRef {
  id: string;
  name: string;
  email?: string;
}

export interface LinkedClientRef {
  id: string;
  companyName: string;
}

export interface SalesLead {
  /** The company's own fields (custom fields): { key: value }. Shown read-only. */
  customFields?: Record<string, unknown>;
  id: string;
  companyName: string;
  contactName?: string;
  email?: string;
  phone?: string;
  notes?: string;
  leadType?: LeadType;
  stage: SpancoStage;
  status: "open" | "converted" | string;
  location?: string;
  state?: string;
  country?: string;
  productPitch?: string;
  callingFeedback?: string;
  meetingAt?: string | null;
  followUpAt?: string | null;
  /** Open past-due Book a meeting — drives overdue highlighting when set. */
  bookedMeetingOverdueAt?: string | null;
  /** Past-due open booked meeting (Start / Complete on Overdue tab). */
  overdueBookedMeeting?: SalesFollowUp | null;
  firstCallAt?: string | null;
  createdFromTimestamp?: string | null;
  companyWebsite?: string;
  briefSummary?: string;
  meetingOutcome?: string;
  meetingMode?: MeetingMode | null;
  owner?: SalesUserRef | null;
  executive?: SalesUserRef | null;
  assignees?: SalesUserRef[];
  executiveName?: string;
  linkedClient?: LinkedClientRef | null;
  updatedAt?: string;
}

export interface SalesFollowUp {
  id: string;
  leadId?: string | null;
  clientId?: string | null;
  type: FollowUpType;
  dueAt?: string | null;
  tbroAt?: string | null;
  notes?: string;
  outcome?: FollowUpOutcome;
  completedAt?: string | null;
  assignedTo?: SalesUserRef | null;
  createdBy?: SalesUserRef | null;
  createdAt?: string;
  visitStatus?: VisitStatus | null;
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
  isBookedMeeting?: boolean;
  manualCompleteAllowedAt?: string | null;
  completeMode?: "gps" | "manual" | null;
}

export interface SalesVisitTrailPoint {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
  capturedAt?: string;
}

export interface SalesVisit {
  id: string;
  type?: FollowUpType;
  visitStatus?: VisitStatus | null;
  visitStatusLabel?: string;
  notes?: string;
  partyName?: string;
  assignedTo?: SalesUserRef | null;
  lead?: { id: string; companyName?: string } | null;
  client?: { id: string; companyName?: string } | null;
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
  durationMinutes?: number | null;
  trailPointCount?: number | null;
  trail?: SalesVisitTrailPoint[];
  attachments?: {
    id: string;
    fileName: string;
    mimeType?: string;
    size?: number;
    kind?: string;
    uploadedAt?: string | null;
  }[];
}

