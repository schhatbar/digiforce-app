import { StyleSheet, Text, View } from "react-native";
import { visitStatusLabel } from "@utils/salesMeetingVisit";
import type { VisitStatus } from "@types/domain";

const TONES: Record<string, { bg: string; fg: string }> = {
  not_started: { bg: "#FEF3C7", fg: "#92400E" },
  in_meeting: { bg: "#DBEAFE", fg: "#1E40AF" },
  completed_on_site: { bg: "#DCFCE7", fg: "#166534" }
};

export function SalesVisitStatusChip({ status }: { status?: VisitStatus | string | null }) {
  const key = status && TONES[status] ? status : "not_started";
  const tone = TONES[key];
  return (
    <View style={[styles.pill, { backgroundColor: tone.bg }]}>
      <Text style={[styles.text, { color: tone.fg }]}>{visitStatusLabel(key)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  text: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase"
  }
});
