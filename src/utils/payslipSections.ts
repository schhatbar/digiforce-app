import type { PayslipLineItem, PayslipRow } from "@api/payrollApi";

const CONTRIBUTION_DEDUCTION_CODES = new Set(["PF_EE", "ESI_EE", "NPS_EE"]);
const EMPLOYER_AS_CONTRIBUTION_CODES = new Set(["NPS_ER"]);

export function formatPayslipMoney(amount: number | undefined | null): string {
  const v = Number(amount);
  if (!Number.isFinite(v)) return "₹0.00";
  return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function roundMoney(n: number): number {
  return Math.round(Number(n) * 100) / 100;
}

function lineAmount(line: PayslipLineItem | undefined, includeArrear = false): number {
  const base = roundMoney(line?.amount ?? 0);
  if (!includeArrear) return base;
  return roundMoney(base + (line?.arrearAmount ?? 0));
}

export type PayslipDisplayLine = PayslipLineItem & {
  displayAmount: number;
  displayYtd: number;
};

function mapDisplayLine(line: PayslipLineItem, includeArrear = false): PayslipDisplayLine {
  const displayAmount = lineAmount(line, includeArrear);
  return {
    ...line,
    name: line?.name || line?.code || "Line",
    displayAmount,
    displayYtd: roundMoney(line?.ytdAmount ?? displayAmount)
  };
}

export function splitPayslipSections(payslip: PayslipRow | null | undefined) {
  const earnings = (payslip?.earnings || []).map(l => mapDisplayLine(l, true));
  const contributions: PayslipDisplayLine[] = [];
  const taxesAndDeductions: PayslipDisplayLine[] = [];

  for (const d of payslip?.deductions || []) {
    const row = mapDisplayLine(d);
    if (CONTRIBUTION_DEDUCTION_CODES.has(String(d.code || ""))) {
      if (d.code === "PF_EE") row.name = "PF Employee";
      contributions.push(row);
    } else {
      if (d.code === "TDS") row.name = "Total Income Tax";
      taxesAndDeductions.push(row);
    }
  }

  for (const e of payslip?.employerContributions || []) {
    if (!EMPLOYER_AS_CONTRIBUTION_CODES.has(String(e.code || ""))) continue;
    const row = mapDisplayLine(e);
    row.name = "NPS Employer";
    contributions.push(row);
  }

  const totalEarnings = roundMoney(earnings.reduce((s, l) => s + l.displayAmount, 0));
  const totalContributions = roundMoney(contributions.reduce((s, l) => s + l.displayAmount, 0));
  const totalTaxes = roundMoney(taxesAndDeductions.reduce((s, l) => s + l.displayAmount, 0));

  return {
    earnings,
    contributions,
    taxesAndDeductions,
    totals: {
      earnings: totalEarnings,
      contributions: totalContributions,
      taxes: totalTaxes,
      netPayable: roundMoney(totalEarnings - totalContributions - totalTaxes)
    }
  };
}
