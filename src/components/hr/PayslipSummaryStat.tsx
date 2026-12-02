import { StyleSheet, Text } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { useAppTheme } from "@hooks/useAppTheme";

type Tone = "net" | "gross" | "deduct" | "days";

type Props = {
  label: string;
  value: string | number;
  hint?: string;
  tone?: Tone;
};

export function PayslipSummaryStat({ label, value, hint, tone = "days" }: Props) {
  const { theme } = useAppTheme();
  const fill =
    tone === "net"
      ? theme.colors.pastelGreen
      : tone === "gross"
        ? theme.colors.pastelPurple
        : tone === "deduct"
          ? theme.colors.errorSurface
          : theme.colors.pastelBlue;

  return (
    <AppCard style={[styles.card, { backgroundColor: fill, borderColor: theme.colors.border }]}>
      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.value, { color: theme.colors.text }]}>{value}</Text>
      {hint ? <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>{hint}</Text> : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: "47%",
    paddingVertical: 12,
    paddingHorizontal: 12
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4
  },
  value: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: "800"
  },
  hint: {
    marginTop: 2,
    fontSize: 11
  }
});
