import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { formatMeetingMode } from "@config/salesLeadMeetingModes";
import { DEFAULT_LEAD_TYPE, formatLeadType } from "@config/salesLeadTypes";
import { formatLeadDateTime } from "@config/salesSpanco";
import type { SalesLead } from "@types/domain";
import { formatAssigneesDisplay } from "@utils/mapSales";
import { openPhoneContactActions } from "@utils/phoneContactActions";
import { theme } from "@theme/theme";

function displayOrDash(value: string | null | undefined): string {
  const text = value != null ? String(value).trim() : "";
  return text || "—";
}

function formatWhen(value: string | null | undefined): string {
  if (value == null || value === "") return "—";
  return formatLeadDateTime(value);
}

type DetailItem = {
  key: string;
  label: string;
  value: string;
  onValuePress?: () => void;
};

/**
 * Client / lead contact values as labels only (matches web LeadClientDetailsReadout).
 * No text inputs — schedule follow-ups on the Follow-ups tab.
 */
export const LeadClientDetailsReadout: React.FC<{ lead: SalesLead }> = ({ lead }) => {
  const leadType = lead.leadType ?? DEFAULT_LEAD_TYPE;
  const isMeeting = leadType === "meeting";

  const items = useMemo(() => {
    const rows: DetailItem[] = [];

    if (lead.linkedClient?.companyName) {
      rows.push({
        key: "linkedClient",
        label: "Linked client",
        value: lead.linkedClient.companyName
      });
    }

    rows.push(
      { key: "company", label: "Company name", value: displayOrDash(lead.companyName) },
      { key: "assignee", label: "Lead assignee", value: formatAssigneesDisplay(lead) },
      { key: "leadType", label: "Lead type", value: formatLeadType(leadType) },
      { key: "contact", label: "Primary contact", value: displayOrDash(lead.contactName) },
      {
        key: "phone",
        label: "Phone numbers",
        value: displayOrDash(lead.phone),
        onValuePress: lead.phone ? () => openPhoneContactActions(lead.phone!) : undefined
      },
      { key: "email", label: "Email", value: displayOrDash(lead.email) },
      { key: "city", label: "City", value: displayOrDash(lead.location) },
      { key: "state", label: "State", value: displayOrDash(lead.state) },
      { key: "country", label: "Country", value: displayOrDash(lead.country) },
      { key: "website", label: "Company website", value: displayOrDash(lead.companyWebsite) },
      { key: "service", label: "Service pitched", value: displayOrDash(lead.productPitch) }
    );

    if (isMeeting) {
      rows.push(
        { key: "meetingAt", label: "Date of meeting", value: formatWhen(lead.meetingAt) },
        {
          key: "meetingMode",
          label: "Mode of meeting",
          value: lead.meetingMode ? formatMeetingMode(lead.meetingMode) : "—"
        }
      );
    } else {
      rows.push({
        key: "firstCallAt",
        label: "First call date",
        value: formatWhen(lead.firstCallAt)
      });
    }

    rows.push({
      key: "followUpAt",
      label: "Follow-up date",
      value: formatWhen(lead.followUpAt)
    });

    return rows;
  }, [isMeeting, lead, leadType]);

  return (
    <View style={styles.wrap}>
      {items.map((item, index) => (
        <LabelValueRow
          key={item.key}
          label={item.label}
          value={item.value}
          onValuePress={item.onValuePress}
          isLast={index === items.length - 1}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginTop: theme.spacing(1)
  }
});
