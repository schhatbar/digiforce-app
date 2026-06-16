import type { SpancoStage } from "@types/domain";

export interface PortalSalesSection {
  total: number;
  open: number;
  byStage: Partial<Record<SpancoStage | string, number>>;
}

export interface PortalRecruitmentSection {
  total: number;
  byStatus: Record<string, number>;
  recent?: Array<{ _id: string; name: string; status?: string }>;
}

export interface PortalApplicationsSection {
  total: number;
  byStatus: Record<string, number>;
}

export interface PortalOverviewSections {
  sales?: PortalSalesSection;
  recruitment?: PortalRecruitmentSection;
  applications?: PortalApplicationsSection;
  jobs?: { total: number; published: number };
  employees?: { total: number; active: number };
  interviews?: { total: number; thisWeek: number };
  tasks?: { total: number; byStatus: Record<string, number> };
  clients?: { total: number; active: number };
}

export interface PortalOverviewStats {
  generatedAt: string;
  sections: PortalOverviewSections;
}
