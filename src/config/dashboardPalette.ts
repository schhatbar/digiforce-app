import type { SpancoStage } from "@types/domain";

export interface ModulePalette {
  primary: string;
  light: string;
  dark: string;
}

export const MODULE_PALETTE = {
  sales: { primary: "#2563EB", light: "#DBEAFE", dark: "#1D4ED8" },
  recruitment: { primary: "#059669", light: "#D1FAE5", dark: "#047857" },
  applications: { primary: "#7C3AED", light: "#EDE9FE", dark: "#6D28D9" },
  jobs: { primary: "#0D9488", light: "#CCFBF1", dark: "#0F766E" },
  employees: { primary: "#EA580C", light: "#FFEDD5", dark: "#C2410C" },
  feedback: { primary: "#E11D48", light: "#FFE4E6", dark: "#BE123C" },
  onboarding: { primary: "#9333EA", light: "#F3E8FF", dark: "#7E22CE" },
  points: { primary: "#F59E0B", light: "#FEF3C7", dark: "#D97706" },
  portal: { primary: "#059669", light: "#D1FAE5", dark: "#047857" },
  leave: { primary: "#0D9488", light: "#CCFBF1", dark: "#0F766E" },
  analytics: { primary: "#7C3AED", light: "#EDE9FE", dark: "#6D28D9" },
  activity: { primary: "#2563EB", light: "#DBEAFE", dark: "#1D4ED8" }
} satisfies Record<string, ModulePalette>;

export const SPANCO_STAGE_COLORS: Record<SpancoStage, string> = {
  SUSPECT: "#64748B",
  PROSPECT: "#2563EB",
  APPROACH: "#4F46E5",
  NEGOTIATION: "#7C3AED",
  CLOSURE: "#F59E0B",
  ORDER_WON: "#059669",
  ORDER_LOST: "#DC2626"
};

export const RECRUITMENT_STATUS_ORDER = [
  "Applied",
  "Screening",
  "Interview",
  "Offered",
  "Hired",
  "Selected",
  "Rejected"
] as const;

export const RECRUITMENT_STATUS_COLORS: Record<string, string> = {
  applied: "#2563EB",
  screening: "#7C3AED",
  interview: "#0D9488",
  offered: "#F59E0B",
  hired: "#059669",
  selected: "#059669",
  rejected: "#DC2626"
};

export const ONBOARDING_TASK_COLORS: Record<string, string> = {
  backlog: "#64748B",
  todo: "#64748B",
  in_progress: "#2563EB",
  done: "#059669",
  blocked: "#DC2626"
};

export const FEEDBACK_KPI_COLORS = [
  MODULE_PALETTE.feedback.primary,
  "#DC2626",
  "#F59E0B",
  "#059669"
] as const;

export const JOB_STAT_COLORS = {
  total: MODULE_PALETTE.jobs.primary,
  published: "#059669"
} as const;

export const EMPLOYEE_STAT_COLORS = {
  total: MODULE_PALETTE.employees.primary,
  active: "#059669"
} as const;

export function paletteAccent(key: string, map: Record<string, string>, fallback: string): string {
  const normalized = key.trim().toLowerCase().replace(/\s+/g, "_");
  return map[normalized] ?? fallback;
}
