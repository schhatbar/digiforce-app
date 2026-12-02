import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "@api/client";
import { getDesignationTree, listChartEmployees } from "@api/employeesApi";
import { DesignationOrgTree } from "@components/hr/DesignationOrgTree";
import { AppCard } from "@components/ui/AppCard";
import { ErrorState } from "@components/ui/ErrorState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SegmentedTabs } from "@components/ui/SegmentedTabs";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import {
  buildChildrenMap,
  countEmployeesInTree,
  getEmployeesOutsideTree,
  groupEmployeesByDesignation
} from "@utils/designationHierarchy";
import { theme } from "@theme/theme";

type ChartTab = "designations" | "employees";

export const DesignationHierarchyScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewEmployees, can } = usePermissions();
  const canManage = can("designation.tree.manage");
  const [chartTab, setChartTab] = useState<ChartTab>("designations");
  const [selectedId, setSelectedId] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());

  const treeQuery = useQuery({
    queryKey: ["designation-tree"],
    queryFn: getDesignationTree
  });
  const employeesQuery = useQuery({
    queryKey: ["employees", "chart"],
    queryFn: listChartEmployees,
    enabled: canViewEmployees
  });

  const nodes = treeQuery.data ?? [];
  const employees = employeesQuery.data ?? [];
  const childrenByParent = useMemo(() => buildChildrenMap(nodes), [nodes]);
  const employeesByDesignation = useMemo(() => groupEmployeesByDesignation(employees), [employees]);
  const employeesInTree = useMemo(
    () => countEmployeesInTree(nodes, employeesByDesignation),
    [nodes, employeesByDesignation]
  );
  const outside = useMemo(() => getEmployeesOutsideTree(nodes, employees), [nodes, employees]);
  const roots = useMemo(() => nodes.filter(node => node.isRoot), [nodes]);

  const isLoading = treeQuery.isLoading || (canViewEmployees && employeesQuery.isLoading);
  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (treeQuery.isError) {
    return (
      <ScreenLayout>
        <ScreenHeader title="Designation Hierarchy" subtitle="Employee Management" icon="git-network-outline" />
        <ErrorState
          message={getApiErrorMessage(treeQuery.error, "Could not load the hierarchy.")}
          onRetry={() => void treeQuery.refetch()}
        />
      </ScreenLayout>
    );
  }

  const rootNames = roots.map(root => root.designation.name).filter(Boolean);
  const chartHint =
    chartTab === "employees"
      ? roots.length
        ? `Employees under each designation · ${roots.length} root${roots.length === 1 ? "" : "s"}`
        : "Employees appear under their designation once the tree is configured"
      : roots.length
        ? `Root${roots.length === 1 ? "" : "s"}: ${rootNames.join(", ")} · ${nodes.length} role${nodes.length === 1 ? "" : "s"}`
        : "No organization root assigned yet";

  const toggle = (key: string) => {
    setCollapsed(current => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <ScreenLayout>
      <ScreenScrollView contentContainerStyle={styles.content}>
        <ScreenHeader
          title="Designation Hierarchy"
          subtitle="Employee Management"
          icon="git-network-outline"
        />

        <Text style={styles.intro}>
          Org chart from the top: root roles, then each role under its manager. Use + / − to expand or collapse a branch.
        </Text>

        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{nodes.length}</Text>
            <Text style={styles.statLabel}>In tree</Text>
          </View>
          {canViewEmployees ? (
            <View style={styles.stat}>
              <Text style={styles.statValue}>{employeesInTree}</Text>
              <Text style={styles.statLabel}>Employees in chart</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.panel}>
        <AppCard>
          <Text style={styles.sectionTitle}>Organization chart</Text>
          <Text style={styles.sectionHint}>{chartHint}</Text>
          {canViewEmployees ? (
            <SegmentedTabs
              options={[
                { id: "designations", label: "Designations", badge: nodes.length },
                { id: "employees", label: "Employees", badge: employeesInTree }
              ]}
              activeId={chartTab}
              onChange={id => setChartTab(id as ChartTab)}
            />
          ) : null}
          <View style={styles.tree}>
            <DesignationOrgTree
              childrenByParent={childrenByParent}
              mode={chartTab === "employees" && canViewEmployees ? "employees" : "designations"}
              employeesByDesignation={employeesByDesignation}
              collapsed={collapsed}
              onToggle={toggle}
              selectedId={selectedId}
              onSelectDesignation={node => setSelectedId(node.designation.id)}
              onOpenEmployee={
                canViewEmployees
                  ? employeeId => navigation.navigate("EmployeeDetail", { employeeId })
                  : undefined
              }
            />
          </View>
        </AppCard>
        </View>

        {chartTab === "employees" && outside.length > 0 ? (
          <View style={styles.panel}>
          <AppCard style={styles.warnCard}>
            <Text style={styles.warnTitle}>
              {outside.length} active employee{outside.length === 1 ? "" : "s"} not shown on this chart
            </Text>
            <Text style={styles.warnBody}>
              Their designation is missing from the hierarchy, or they have no designation assigned.
            </Text>
            <View style={styles.chips}>
              {outside.slice(0, 8).map(emp => (
                <Pressable
                  key={emp.id}
                  style={styles.chip}
                  onPress={() => navigation.navigate("EmployeeDetail", { employeeId: emp.id })}
                >
                  <Text style={styles.chipText}>
                    {emp.fullName}
                    <Text style={styles.chipMeta}> · {emp.designationName || "No designation"}</Text>
                  </Text>
                </Pressable>
              ))}
              {outside.length > 8 ? (
                <Text style={styles.more}>+{outside.length - 8} more</Text>
              ) : null}
            </View>
          </AppCard>
          </View>
        ) : null}

        <View style={styles.panel}>
        <AppCard>
          <Text style={styles.sectionTitle}>How to use the chart</Text>
          <Text style={styles.tip}>Each branch has its own + / −. Collapse one section and leave another open.</Text>
          <Text style={styles.tip}>On Employees, hide people at a role separately from the sub-roles below it.</Text>
          <Text style={styles.tip}>A collapsed card shows how many roles or people are hidden.</Text>
          <Text style={styles.tip}>Tap an employee to open their profile.</Text>
        </AppCard>
        </View>

        <View style={styles.panel}>
          <AppCard style={styles.noteCard}>
            <Text style={styles.note}>
              {canManage
                ? "You can add or move roles on the web Designation Hierarchy screen. This view stays in sync with that tree."
                : "View-only access. Ask an admin to update the hierarchy."}
            </Text>
          </AppCard>
        </View>
      </ScreenScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: theme.spacing(4), gap: theme.spacing(3) },
  panel: { marginHorizontal: theme.spacing(4) },
  intro: {
    marginHorizontal: theme.spacing(4),
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary
  },
  stats: {
    marginHorizontal: theme.spacing(4),
    flexDirection: "row",
    gap: theme.spacing(2)
  },
  stat: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: "#F5F3FF",
    borderWidth: 1,
    borderColor: "#DDD6FE",
    padding: theme.spacing(3)
  },
  statValue: { fontSize: 22, fontWeight: "800", color: "#5B21B6" },
  statLabel: { marginTop: 2, fontSize: 12, fontWeight: "600", color: "#6D28D9" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: theme.colors.text },
  sectionHint: {
    marginTop: 4,
    marginBottom: theme.spacing(3),
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.textSecondary
  },
  tree: { marginTop: theme.spacing(3) },
  warnCard: { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" },
  warnTitle: { fontSize: 14, fontWeight: "700", color: "#78350F" },
  warnBody: { marginTop: 4, fontSize: 12, lineHeight: 16, color: "#92400E" },
  chips: { marginTop: theme.spacing(2), gap: theme.spacing(1) },
  chip: {
    alignSelf: "flex-start",
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: "#FDE68A",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1)
  },
  chipText: { fontSize: 12, fontWeight: "600", color: "#78350F" },
  chipMeta: { fontWeight: "500", color: "#B45309" },
  more: { fontSize: 12, color: "#92400E" },
  tip: { marginTop: theme.spacing(2), fontSize: 13, lineHeight: 18, color: theme.colors.textSecondary },
  noteCard: { backgroundColor: theme.colors.chipInactiveBg },
  note: { fontSize: 12, lineHeight: 18, color: theme.colors.textSecondary }
});
