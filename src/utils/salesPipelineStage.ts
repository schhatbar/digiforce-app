import { SPANCO_STAGES, STAGE_LABELS } from "@config/salesSpanco";
import type { SpancoStage } from "@types/domain";

/**
 * Closure + terminal stages — follow-up overdue rules do not apply.
 * Stage transitions are always forward-only for every SPANCO stage.
 */
export const NO_REGRESS_FROM_STAGES: SpancoStage[] = [
  "CLOSURE",
  "ORDER_WON",
  "ORDER_LOST"
];

export const OVERDUE_FOLLOW_UP_EXEMPT_STAGES = NO_REGRESS_FROM_STAGES;

export function isOverdueFollowUpApplicable(stage: string | undefined | null): boolean {
  const normalized = normalizeLeadStage(stage);
  if (normalized == null) return true;
  return !OVERDUE_FOLLOW_UP_EXEMPT_STAGES.includes(normalized);
}

export function normalizeLeadStage(stage: string | undefined | null): SpancoStage | null {
  const s = String(stage ?? "")
    .trim()
    .toUpperCase() as SpancoStage;
  return SPANCO_STAGES.includes(s) ? s : null;
}

export function getPipelineStageIndex(stage: string | undefined | null): number {
  const normalized = normalizeLeadStage(stage);
  if (normalized == null) return -1;
  return SPANCO_STAGES.indexOf(normalized);
}

/** Allowed targets = current stage and all later stages (forward-only). */
export function getAllowedTargetStages(fromStage: string | undefined | null): SpancoStage[] {
  const from = normalizeLeadStage(fromStage);
  if (from == null) return [...SPANCO_STAGES];
  const fromIdx = getPipelineStageIndex(from);
  if (fromIdx < 0) return [...SPANCO_STAGES];
  return SPANCO_STAGES.slice(fromIdx);
}

export function canTransitionLeadStage(
  fromStage: string | undefined | null,
  toStage: string | undefined | null
): { ok: true } | { ok: false; message: string } {
  const from = normalizeLeadStage(fromStage);
  const to = normalizeLeadStage(toStage);
  if (from == null || to == null) {
    return { ok: false, message: "Invalid stage" };
  }
  if (from === to) return { ok: true };
  const fromIdx = getPipelineStageIndex(from);
  const toIdx = getPipelineStageIndex(to);
  if (toIdx < fromIdx) {
    return {
      ok: false,
      message: `Cannot move lead backward from ${STAGE_LABELS[from]} to ${STAGE_LABELS[to]}. Stages only move forward.`
    };
  }
  return { ok: true };
}

export function isLeadStageRegressionLocked(stage: string | undefined | null): boolean {
  const normalized = normalizeLeadStage(stage);
  return normalized != null && NO_REGRESS_FROM_STAGES.includes(normalized);
}
