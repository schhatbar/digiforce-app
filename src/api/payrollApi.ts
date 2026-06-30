import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface PayslipRow {
  _id: string;
  netPay: number;
  pdfUrl?: string;
  payrollRun?: { month: number; year: number; finalizedAt?: string };
}

export async function fetchMyPayslips() {
  const res = await apiClient.get("/hr/payroll/payslips/mine");
  return unwrapApiData<{ payslips: PayslipRow[]; employee: { fullName: string; employeeCode: string } | null }>(res.data);
}
