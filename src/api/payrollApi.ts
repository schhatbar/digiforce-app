import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface PayslipRunRef {
  month?: number;
  year?: number;
  finalizedAt?: string;
}

export interface PayslipLineItem {
  code?: string;
  name?: string;
  amount?: number;
  arrearAmount?: number;
  ytdAmount?: number;
}

export interface PayslipRow {
  _id: string;
  netPay: number;
  grossEarnings?: number;
  totalDeductions?: number;
  paidDays?: number;
  lopDays?: number;
  totalWorkingDays?: number;
  pdfUrl?: string;
  payrollRun?: PayslipRunRef;
  earnings?: PayslipLineItem[];
  deductions?: PayslipLineItem[];
  employerContributions?: PayslipLineItem[];
}

export interface MyPayslipsPayload {
  payslips: PayslipRow[];
  employee: { fullName: string; employeeCode: string } | null;
}

export async function fetchMyPayslips(): Promise<MyPayslipsPayload> {
  const res = await apiClient.get("/hr/payroll/payslips/mine");
  const data = unwrapApiData<MyPayslipsPayload>(res.data);
  return {
    payslips: Array.isArray(data?.payslips) ? data.payslips : [],
    employee: data?.employee ?? null
  };
}

export async function fetchMyPayslipPdfUrl(payslipId: string): Promise<string> {
  const res = await apiClient.get(`/hr/payroll/payslips/mine/${payslipId}/pdf-url`);
  const data = unwrapApiData<{ url?: string }>(res.data);
  const url = String(data?.url || "").trim();
  if (!url) {
    throw new Error("Payslip PDF is not available yet.");
  }
  return url;
}
