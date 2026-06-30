import { StyleSheet } from "react-native";
import { theme } from "@theme/theme";

export const dashboardLayout = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  content: {
    paddingHorizontal: theme.spacing(3),
    paddingTop: theme.spacing(1)
  },
  contentPadded: {
    padding: theme.spacing(3)
  },
  kpiRow: {
    flexDirection: "row",
    alignItems: "stretch",
    flexWrap: "wrap",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3)
  },
  kpiRowHalf: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3)
  },
  miniRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2)
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: theme.spacing(2)
  },
  linkHint: {
    marginTop: theme.spacing(2),
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.primary
  },
  inlineEmpty: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20
  }
});
