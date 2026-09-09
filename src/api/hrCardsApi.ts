import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface HrMeEmployee {
  _id: string;
  employeeCode?: string;
  fullName: string;
  workEmail?: string;
  phone?: string;
  designation?: { _id?: string; name?: string } | null;
  department?: string;
  location?: string;
  employmentType?: string;
  joiningDate?: string | null;
  manager?: { _id?: string; fullName?: string } | null;
  hasPhoto?: boolean;
  photoUrl?: string | null;
}

export interface HrMeProfile {
  user: {
    _id: string;
    name: string;
    email: string;
    branch?: { name?: string } | null;
  };
  employee: HrMeEmployee | null;
}

export interface EmployeeCardPayload {
  kind: "visiting" | "id";
  fullName: string;
  designation?: string;
  department?: string;
  companyName?: string;
  companyLogoUrl?: string | null;
  workEmail?: string;
  phone?: string;
  website?: string;
  tagline?: string;
  location?: string;
  officeAddress?: string;
  companyPhone?: string;
  employeeCode?: string;
  joiningDate?: string | null;
  shareUrl?: string;
  hasPhoto?: boolean;
  photoUrl?: string | null;
}

export interface HrMeCards {
  companyName?: string;
  companyLogoUrl?: string | null;
  photoUrl?: string | null;
  hasPhoto?: boolean;
  visiting: EmployeeCardPayload;
  id: EmployeeCardPayload;
}

export async function fetchHrMeProfile(): Promise<HrMeProfile> {
  const response = await apiClient.get("/hr/me/profile");
  return unwrapApiData<HrMeProfile>(response.data);
}

export async function fetchHrMeCards(): Promise<HrMeCards> {
  const response = await apiClient.get("/hr/me/cards");
  return unwrapApiData<HrMeCards>(response.data);
}

export async function uploadMyPhoto(file: {
  uri: string;
  name: string;
  type: string;
}): Promise<{ photoUrl?: string; hasPhoto?: boolean }> {
  const form = new FormData();
  form.append("photo", {
    uri: file.uri,
    name: file.name,
    type: file.type
  } as unknown as Blob);
  const response = await apiClient.post("/hr/me/photo", form, {
    timeout: 60000
  });
  return unwrapApiData(response.data);
}
