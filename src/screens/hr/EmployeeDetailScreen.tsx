import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "@api/client";
import { getEmployee, type EmployeeDetail } from "@api/employeesApi";
import { EmployeeCompensationPanel } from "@components/hr/EmployeeCompensationPanel";
import { EmployeeStatusBadge } from "@components/hr/EmployeeStatusBadge";
import { ProfileSectionCard, type ProfileField } from "@components/hr/ProfileSectionCard";
import { ErrorState } from "@components/ui/ErrorState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SegmentedTabs } from "@components/ui/SegmentedTabs";
import type { RootStackParamList } from "@navigation/routes";
import { formatDateDisplay } from "@utils/dateFormat";
import { personInitials } from "@utils/designationHierarchy";
import { openPhoneContactActions } from "@utils/phoneContactActions";
import { theme } from "@theme/theme";
import { CustomFieldsCard } from "@components/customFields/CustomFieldsCard";

type DetailTab = "profile" | "compensation";

function dateValue(value?: string): string | undefined {
  const formatted = formatDateDisplay(value);
  return formatted || undefined;
}

function educationValue(employee: EmployeeDetail): string | undefined {
  if (employee.education.length === 0) return undefined;
  return employee.education
    .map(row =>
      [row.degree, row.institution, row.specialization, row.graduationYear, row.score]
        .filter(Boolean)
        .join(" · ")
    )
    .join("\n");
}

export const EmployeeDetailScreen: React.FC = () => {
  const { employeeId } = useRoute<RouteProp<RootStackParamList, "EmployeeDetail">>().params;
  const [tab, setTab] = useState<DetailTab>("profile");
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["employee", employeeId],
    queryFn: () => getEmployee(employeeId)
  });

  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (isError || !data) {
    return (
      <ScreenLayout>
        <ScreenHeader title="Employee" />
        <ErrorState
          message={getApiErrorMessage(error, "Could not load this employee.")}
          onRetry={() => void refetch()}
        />
      </ScreenLayout>
    );
  }

  const personal: ProfileField[] = [
    { label: "Employee code", value: data.employeeCode },
    { label: "Full name", value: data.fullName },
    { label: "Work email", value: data.workEmail },
    { label: "Personal email", value: data.personalEmail },
    {
      label: "Phone",
      value: data.phone,
      onValuePress: data.phone ? () => openPhoneContactActions(data.phone!) : undefined
    },
    { label: "Date of birth", value: dateValue(data.dob) },
    { label: "Gender", value: data.gender },
    { label: "Location", value: data.location },
    { label: "Department", value: data.department },
    { label: "Residential address", value: data.address }
  ];

  const role: ProfileField[] = [
    { label: "Designation", value: data.designation },
    { label: "Shift", value: data.shiftLabel },
    { label: "Reporting manager", value: data.managerName },
    { label: "Employment type", value: data.employmentType },
    { label: "Employment status", value: data.status },
    { label: "Joining date", value: dateValue(data.joiningDate) },
    { label: "Probation end date", value: dateValue(data.probationEndDate) },
    { label: "Confirmation date", value: dateValue(data.confirmationDate) }
  ];

  const ids: ProfileField[] = [
    { label: "PAN", value: data.governmentIds.pan },
    { label: "UAN", value: data.governmentIds.uan },
    { label: "PF number", value: data.governmentIds.pfNumber },
    { label: "Aadhaar", value: data.governmentIds.aadhaar },
    { label: "Passport", value: data.governmentIds.passport }
  ];

  const bank: ProfileField[] = [
    { label: "Account holder name", value: data.bankDetails.accountHolderName },
    { label: "Bank name", value: data.bankDetails.bankName },
    { label: "Account number", value: data.bankDetails.accountNumber },
    { label: "IFSC code", value: data.bankDetails.ifscCode }
  ];

  const emergency: ProfileField[] = [
    { label: "Contact name", value: data.emergencyContactName },
    {
      label: "Contact phone",
      value: data.emergencyContactPhone,
      onValuePress: data.emergencyContactPhone
        ? () => openPhoneContactActions(data.emergencyContactPhone!)
        : undefined
    }
  ];

  return (
    <ScreenLayout>
      <ScreenScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Employee" subtitle={data.employeeCode} />

        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{personInitials(data.fullName)}</Text>
          </View>
          <View style={styles.heroText}>
            <Text style={styles.name}>{data.fullName}</Text>
            <View style={styles.badgeRow}>
              <EmployeeStatusBadge status={data.status} />
              {data.isActive === false ? (
                <View style={styles.inactive}>
                  <Text style={styles.inactiveText}>Inactive</Text>
                </View>
              ) : null}
            </View>
            {data.designation ? <Text style={styles.roleLine}>{data.designation}</Text> : null}
            {data.department ? <Text style={styles.roleLine}>{data.department}</Text> : null}
          </View>
        </View>

        <View style={styles.tabs}>
          <SegmentedTabs
            options={[
              { id: "profile", label: "Profile" },
              { id: "compensation", label: "Compensation" }
            ]}
            activeId={tab}
            onChange={id => setTab(id as DetailTab)}
          />
        </View>

        {tab === "profile" ? (
          <View style={styles.stack}>
            <ProfileSectionCard
              icon="person-outline"
              title="Personal details"
              description="Identity and contact information for HR records and the directory."
              fields={personal}
            />
            <ProfileSectionCard
              icon="briefcase-outline"
              title="Role and employment"
              description="Designation, manager, and dates used for leave and payroll."
              fields={role}
            />
            <CustomFieldsCard entity="employee" values={data.customFields} />
            <ProfileSectionCard
              icon="school-outline"
              title="Education"
              fields={[{ label: "Qualifications", value: educationValue(data) }]}
            />
            <ProfileSectionCard
              icon="log-in-outline"
              title="Portal user"
              description="Login linked to this employee record."
              fields={[{ label: "Linked user", value: data.portalUser }]}
            />
            <ProfileSectionCard
              icon="card-outline"
              title="Government IDs"
              fields={ids}
            />
            <ProfileSectionCard icon="business-outline" title="Bank details" fields={bank} />
            <ProfileSectionCard
              icon="call-outline"
              title="Emergency contact"
              fields={emergency}
            />
            {data.notes ? (
              <ProfileSectionCard
                icon="document-text-outline"
                title="Notes"
                fields={[{ label: "Notes", value: data.notes }]}
              />
            ) : null}
          </View>
        ) : (
          <View style={styles.stack}>
            <EmployeeCompensationPanel employeeId={employeeId} />
          </View>
        )}
      </ScreenScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingBottom: theme.spacing(4),
    gap: theme.spacing(3)
  },
  hero: {
    marginHorizontal: theme.spacing(4),
    flexDirection: "row",
    gap: theme.spacing(3),
    alignItems: "flex-start"
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primaryLight
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.primaryDark
  },
  heroText: { flex: 1, gap: theme.spacing(1) },
  name: { fontSize: 22, fontWeight: "800", color: theme.colors.text },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing(1) },
  inactive: {
    borderRadius: theme.radius.pill,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: theme.spacing(2),
    paddingVertical: 2
  },
  inactiveText: { fontSize: 12, fontWeight: "700", color: "#92400E" },
  roleLine: { fontSize: 13, color: theme.colors.textSecondary },
  tabs: { marginHorizontal: theme.spacing(4) },
  stack: {
    paddingHorizontal: theme.spacing(4),
    gap: theme.spacing(3)
  }
});
