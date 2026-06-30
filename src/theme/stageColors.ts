import type { SpancoStage } from "@types/domain";

const STAGE_COLORS: Record<SpancoStage, { bg: string; text: string; accent: string }> = {
  SUSPECT: { bg: "#E0E7FF", text: "#3730A3", accent: "#6366F1" },
  PROSPECT: { bg: "#DBEAFE", text: "#1D4ED8", accent: "#3B82F6" },
  APPROACH: { bg: "#CCFBF1", text: "#0F766E", accent: "#14B8A6" },
  NEGOTIATION: { bg: "#FEF3C7", text: "#B45309", accent: "#F59E0B" },
  CLOSURE: { bg: "#D1FAE5", text: "#047857", accent: "#10B981" },
  ORDER_WON: { bg: "#DCFCE7", text: "#15803D", accent: "#22C55E" },
  ORDER_LOST: { bg: "#FEE2E2", text: "#B91C1C", accent: "#EF4444" }
};

export function getStageColor(stage: SpancoStage) {
  return STAGE_COLORS[stage] ?? STAGE_COLORS.SUSPECT;
}
