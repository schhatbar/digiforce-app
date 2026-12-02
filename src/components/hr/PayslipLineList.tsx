import { StyleSheet, Text, View } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { useAppTheme } from "@hooks/useAppTheme";
import { formatPayslipMoney, type PayslipDisplayLine } from "@utils/payslipSections";

type Props = {
  title: string;
  lines: PayslipDisplayLine[];
  emptyMessage: string;
};

export function PayslipLineList({ title, lines, emptyMessage }: Props) {
  const { theme } = useAppTheme();
  return (
    <AppCard>
      <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
      {lines.length ? (
        <View style={styles.rows}>
          {lines.map((line, index) => (
            <LabelValueRow
              key={`${line.code || line.name}-${index}`}
              label={line.name || line.code || "Line"}
              value={formatPayslipMoney(line.displayAmount)}
              isLast={index === lines.length - 1}
            />
          ))}
        </View>
      ) : (
        <Text style={[styles.empty, { color: theme.colors.textSecondary }]}>{emptyMessage}</Text>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 4
  },
  rows: {
    marginTop: 4
  },
  empty: {
    marginTop: 8,
    fontSize: 13
  }
});
