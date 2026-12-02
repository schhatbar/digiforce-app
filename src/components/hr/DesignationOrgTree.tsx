import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ChartEmployee, DesignationHierarchyNode } from "@api/employeesApi";
import { formatReportsToLabel, personInitials } from "@utils/designationHierarchy";
import { theme } from "@theme/theme";

interface DesignationOrgTreeProps {
  childrenByParent: Map<string, DesignationHierarchyNode[]>;
  mode: "designations" | "employees";
  employeesByDesignation: Map<string, ChartEmployee[]>;
  collapsed: Set<string>;
  onToggle: (key: string) => void;
  selectedId?: string;
  onSelectDesignation?: (node: DesignationHierarchyNode) => void;
  onOpenEmployee?: (employeeId: string) => void;
}

function branchKey(designationId: string): string {
  return `branch:${designationId}`;
}

function peopleKey(designationId: string): string {
  return `people:${designationId}`;
}

function CollapseButton({
  expanded,
  label,
  onPress
}: {
  expanded: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={styles.collapse}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={expanded ? "remove" : "add"} size={14} color="#6D28D9" />
    </Pressable>
  );
}

function DesignationCard({
  node,
  selected,
  hiddenCount,
  onPress
}: {
  node: DesignationHierarchyNode;
  selected: boolean;
  hiddenCount: number;
  onPress?: () => void;
}) {
  const name = node.designation.name;
  return (
    <Pressable
      onPress={onPress}
      style={[styles.card, selected && styles.cardSelected]}
      accessibilityRole="button"
      accessibilityLabel={name}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{personInitials(name)}</Text>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{name}</Text>
          {node.isRoot ? <Text style={styles.rootChip}>Root role</Text> : null}
        </View>
        <Text style={styles.meta}>{node.level?.name || "—"}</Text>
        <Text style={styles.subtle}>{formatReportsToLabel(node)}</Text>
        {node.level?.code ? <Text style={styles.levelCode}>{node.level.code}</Text> : null}
        {hiddenCount > 0 ? (
          <Text style={styles.hiddenBadge}>
            {hiddenCount} role{hiddenCount === 1 ? "" : "s"} hidden
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function EmployeeCard({
  employee,
  onPress
}: {
  employee: ChartEmployee;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.card} accessibilityRole="button">
      <View style={[styles.avatar, styles.avatarPeople]}>
        <Text style={styles.avatarText}>{personInitials(employee.fullName)}</Text>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.title}>{employee.fullName}</Text>
        <Text style={styles.code}>{employee.employeeCode || "—"}</Text>
        {employee.department ? <Text style={styles.meta}>{employee.department}</Text> : null}
        <Text style={styles.subtle}>
          {employee.managerName ? `Reports to ${employee.managerName}` : "No reporting manager"}
        </Text>
      </View>
    </Pressable>
  );
}

function Branch({
  node,
  depth,
  props
}: {
  node: DesignationHierarchyNode;
  depth: number;
  props: DesignationOrgTreeProps;
}) {
  const designationId = node.designation.id;
  const children = props.childrenByParent.get(designationId) ?? [];
  const people = props.employeesByDesignation.get(designationId) ?? [];
  const branchCollapsed = children.length > 0 && props.collapsed.has(branchKey(designationId));
  const peopleCollapsed = people.length > 0 && props.collapsed.has(peopleKey(designationId));
  const selected = props.selectedId === designationId;

  return (
    <View style={{ marginLeft: depth > 0 ? theme.spacing(3) : 0 }}>
      {props.mode === "employees" ? (
        <View style={styles.slot}>
          <Text style={styles.slotEyebrow}>Designation</Text>
          <Text style={styles.slotTitle}>{node.designation.name}</Text>
          <Text style={styles.meta}>{node.level?.name || "—"}</Text>
          <Text style={styles.vacant}>
            {people.length === 0
              ? "Vacant"
              : `${people.length} employee${people.length === 1 ? "" : "s"}`}
          </Text>
          {peopleCollapsed && people.length > 0 ? (
            <Text style={styles.hiddenBadge}>
              {people.length} employee{people.length === 1 ? "" : "s"} hidden
            </Text>
          ) : null}
          {branchCollapsed && children.length > 0 ? (
            <Text style={styles.hiddenBadge}>
              {children.length} sub-role{children.length === 1 ? "" : "s"} hidden
            </Text>
          ) : null}
        </View>
      ) : (
        <DesignationCard
          node={node}
          selected={selected}
          hiddenCount={branchCollapsed ? children.length : 0}
          onPress={() => props.onSelectDesignation?.(node)}
        />
      )}

      {props.mode === "employees" && people.length > 0 ? (
        <View style={styles.toggleRow}>
          <CollapseButton
            expanded={!peopleCollapsed}
            label={peopleCollapsed ? "Show employees" : "Hide employees"}
            onPress={() => props.onToggle(peopleKey(designationId))}
          />
          <Text style={styles.toggleLabel}>{peopleCollapsed ? "Show people" : "Hide people"}</Text>
        </View>
      ) : null}
      {props.mode === "employees" && !peopleCollapsed
        ? people.map(employee => (
            <EmployeeCard
              key={employee.id}
              employee={employee}
              onPress={props.onOpenEmployee ? () => props.onOpenEmployee?.(employee.id) : undefined}
            />
          ))
        : null}

      {children.length > 0 ? (
        <View style={styles.toggleRow}>
          <CollapseButton
            expanded={!branchCollapsed}
            label={branchCollapsed ? "Expand roles below" : "Collapse roles below"}
            onPress={() => props.onToggle(branchKey(designationId))}
          />
          <Text style={styles.toggleLabel}>
            {branchCollapsed ? `Show ${children.length} below` : `Hide ${children.length} below`}
          </Text>
        </View>
      ) : null}

      {!branchCollapsed
        ? children.map(child => (
            <Branch
              key={`${child.id}-${designationId}`}
              node={child}
              depth={depth + 1}
              props={props}
            />
          ))
        : null}
    </View>
  );
}

export const DesignationOrgTree: React.FC<DesignationOrgTreeProps> = props => {
  const roots = props.childrenByParent.get("root") ?? [];
  if (roots.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No hierarchy configured yet</Text>
        <Text style={styles.emptyBody}>
          Set an organization root role on the web, then place each role under its manager.
        </Text>
      </View>
    );
  }
  return (
    <View>
      {roots.map(root => (
        <Branch key={root.id} node={root} depth={0} props={props} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: theme.spacing(2),
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing(3),
    marginBottom: theme.spacing(2)
  },
  cardSelected: {
    borderColor: "#A78BFA",
    backgroundColor: "#F5F3FF"
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EDE9FE"
  },
  avatarPeople: { backgroundColor: "#DBEAFE" },
  avatarText: { fontSize: 13, fontWeight: "800", color: "#5B21B6" },
  cardBody: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: theme.spacing(1) },
  title: { fontSize: 15, fontWeight: "700", color: theme.colors.text },
  rootChip: {
    overflow: "hidden",
    borderRadius: theme.radius.pill,
    backgroundColor: "#EDE9FE",
    color: "#5B21B6",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  meta: { marginTop: 2, fontSize: 12, color: theme.colors.textSecondary },
  subtle: { marginTop: 2, fontSize: 12, color: "#94A3B8" },
  code: { marginTop: 2, fontSize: 12, fontFamily: "monospace", color: theme.colors.textSecondary },
  levelCode: {
    marginTop: theme.spacing(1),
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: theme.colors.textSecondary
  },
  hiddenBadge: {
    marginTop: theme.spacing(1),
    alignSelf: "flex-start",
    overflow: "hidden",
    borderRadius: theme.radius.pill,
    backgroundColor: "#EDE9FE",
    color: "#5B21B6",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  slot: {
    borderWidth: 1,
    borderColor: "#DDD6FE",
    backgroundColor: "#F5F3FF",
    borderRadius: 14,
    padding: theme.spacing(3),
    marginBottom: theme.spacing(2),
    alignItems: "flex-start"
  },
  slotEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: "#7C3AED"
  },
  slotTitle: { marginTop: 2, fontSize: 15, fontWeight: "800", color: theme.colors.text },
  vacant: {
    marginTop: theme.spacing(1),
    borderRadius: theme.radius.pill,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DDD6FE",
    overflow: "hidden",
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
    marginLeft: theme.spacing(1)
  },
  collapse: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DDD6FE"
  },
  toggleLabel: { fontSize: 12, fontWeight: "600", color: "#6D28D9" },
  empty: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: theme.colors.border,
    borderRadius: 14,
    padding: theme.spacing(5),
    alignItems: "center"
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: theme.colors.text, textAlign: "center" },
  emptyBody: {
    marginTop: theme.spacing(1),
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
    textAlign: "center"
  }
});
