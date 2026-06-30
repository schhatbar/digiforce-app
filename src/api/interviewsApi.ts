import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface InterviewRow {
  id: string;
  status?: string;
  type?: string;
  scheduledAt?: string;
  candidateName?: string;
  jobTitle?: string;
  round?: number;
  duration?: number;
  location?: string;
  meetingLink?: string;
  notes?: string;
  applicationId?: string;
}

export interface InterviewFeedbackRow {
  id: string;
  interviewerName?: string;
  interviewerEmail?: string;
  rating?: number;
  recommendation?: string;
  strengths?: string;
  weaknesses?: string;
  notes?: string;
}

function mapInterviewRow(row: Record<string, unknown>): InterviewRow {
  const application = row.applicationId as Record<string, unknown> | undefined;
  const applicationAlt = row.application as Record<string, unknown> | undefined;
  const app = application ?? applicationAlt;
  const candidate = app?.candidateId as Record<string, unknown> | undefined;
  const candidateAlt = app?.candidate as Record<string, unknown> | undefined;
  const job = app?.jobId as Record<string, unknown> | undefined;
  const jobAlt = app?.job as Record<string, unknown> | undefined;

  return {
    id: String(row._id ?? row.id),
    status: row.status != null ? String(row.status) : undefined,
    type: row.type != null ? String(row.type) : undefined,
    scheduledAt: row.scheduledAt != null ? String(row.scheduledAt) : undefined,
    candidateName:
      candidate?.name != null
        ? String(candidate.name)
        : candidateAlt?.name != null
          ? String(candidateAlt.name)
          : undefined,
    jobTitle:
      job?.title != null ? String(job.title) : jobAlt?.title != null ? String(jobAlt.title) : undefined,
    round: typeof row.round === "number" ? row.round : undefined,
    duration: typeof row.duration === "number" ? row.duration : undefined,
    location: row.location != null ? String(row.location) : undefined,
    meetingLink: row.meetingLink != null ? String(row.meetingLink) : undefined,
    notes: row.notes != null ? String(row.notes) : undefined,
    applicationId:
      app?._id != null
        ? String(app._id)
        : row.application != null
          ? String(row.application)
          : undefined
  };
}

export async function listInterviews(params?: {
  page?: number;
  limit?: number;
  status?: string;
  from?: string;
  to?: string;
}): Promise<InterviewRow[]> {
  const response = await apiClient.get("/interviews", { params });
  const data = unwrapApiData<{ interviews?: unknown[] }>(response.data);
  return (data.interviews ?? []).map(row => mapInterviewRow(row as Record<string, unknown>));
}

export async function getInterview(id: string): Promise<InterviewRow> {
  const response = await apiClient.get(`/interviews/${id}`);
  const data = unwrapApiData<{ interview?: Record<string, unknown> }>(response.data);
  const r =
    data.interview ??
    (unwrapApiData<Record<string, unknown>>(response.data) as Record<string, unknown>);
  return mapInterviewRow(r);
}

export interface ScheduleInterviewInput {
  applicationId: string;
  scheduledAt: string;
  type?: "Phone" | "Video" | "In-person" | "Technical" | "HR";
  duration?: number;
  round?: number;
  location?: string;
  meetingLink?: string;
  interviewers?: string[];
  notes?: string;
}

export async function scheduleInterview(body: ScheduleInterviewInput): Promise<InterviewRow> {
  const response = await apiClient.post("/interviews", body);
  const data = unwrapApiData<{ interview?: Record<string, unknown> }>(response.data);
  return mapInterviewRow(data.interview ?? {});
}

export type UpdateInterviewInput = Partial<
  Omit<ScheduleInterviewInput, "applicationId"> & { applicationId?: string }
>;

export async function updateInterview(id: string, body: UpdateInterviewInput): Promise<InterviewRow> {
  const response = await apiClient.put(`/interviews/${id}`, body);
  const data = unwrapApiData<{ interview?: Record<string, unknown> }>(response.data);
  return mapInterviewRow(data.interview ?? {});
}

export async function cancelInterview(id: string): Promise<InterviewRow> {
  const response = await apiClient.patch(`/interviews/${id}/cancel`);
  const data = unwrapApiData<{ interview?: Record<string, unknown> }>(response.data);
  return mapInterviewRow(data.interview ?? {});
}

export async function completeInterview(id: string): Promise<InterviewRow> {
  const response = await apiClient.patch(`/interviews/${id}/complete`);
  const data = unwrapApiData<{ interview?: Record<string, unknown> }>(response.data);
  return mapInterviewRow(data.interview ?? {});
}

export interface SubmitInterviewFeedbackInput {
  rating: number;
  recommendation: "Hire" | "No Hire" | "Maybe";
  strengths?: string;
  weaknesses?: string;
  notes?: string;
}

export async function submitFeedback(
  id: string,
  body: SubmitInterviewFeedbackInput
): Promise<InterviewFeedbackRow> {
  const response = await apiClient.post(`/interviews/${id}/feedback`, body);
  const data = unwrapApiData<{ feedback?: Record<string, unknown> }>(response.data);
  return mapInterviewFeedback(data.feedback ?? {});
}

export async function getInterviewFeedback(id: string): Promise<{
  feedback: InterviewFeedbackRow[];
  count: number;
}> {
  const response = await apiClient.get(`/interviews/${id}/feedback`);
  const data = unwrapApiData<{ feedback?: unknown[]; count?: number }>(response.data);
  const feedback = (data.feedback ?? []).map(row =>
    mapInterviewFeedback(row as Record<string, unknown>)
  );
  return { feedback, count: data.count ?? feedback.length };
}

function mapInterviewFeedback(row: Record<string, unknown>): InterviewFeedbackRow {
  const interviewer = row.interviewer as Record<string, unknown> | undefined;
  return {
    id: String(row._id ?? row.id),
    interviewerName: interviewer?.name != null ? String(interviewer.name) : undefined,
    interviewerEmail: interviewer?.email != null ? String(interviewer.email) : undefined,
    rating: typeof row.rating === "number" ? row.rating : undefined,
    recommendation: row.recommendation != null ? String(row.recommendation) : undefined,
    strengths: row.strengths != null ? String(row.strengths) : undefined,
    weaknesses: row.weaknesses != null ? String(row.weaknesses) : undefined,
    notes: row.notes != null ? String(row.notes) : undefined
  };
}
