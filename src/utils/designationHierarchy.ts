import type { ChartEmployee, DesignationHierarchyNode } from "@api/employeesApi";

const INACTIVE = new Set(["Inactive", "Suspended", "Former", "Separated"]);

export function isInactiveWorkforceStatus(status?: string): boolean {
  return INACTIVE.has(String(status ?? ""));
}

export function personInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function formatReportsToLabel(node: DesignationHierarchyNode): string {
  if (node.isRoot) return "Organization root";
  const names = node.parentDesignations.map(parent => parent.name).filter(Boolean);
  if (names.length === 0) return "—";
  if (names.length === 1) return `Reports to ${names[0]}`;
  if (names.length === 2) return `Reports to ${names[0]} and ${names[1]}`;
  return `Reports to ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function buildChildrenMap(
  nodes: DesignationHierarchyNode[]
): Map<string, DesignationHierarchyNode[]> {
  const map = new Map<string, DesignationHierarchyNode[]>();
  const push = (key: string, node: DesignationHierarchyNode) => {
    const list = map.get(key) ?? [];
    list.push(node);
    map.set(key, list);
  };

  nodes.forEach(node => {
    if (node.isRoot) {
      push("root", node);
      return;
    }
    const parentIds = node.parentDesignations.map(parent => parent.id).filter(Boolean);
    if (parentIds.length === 0) {
      push("root", node);
      return;
    }
    parentIds.forEach(parentId => push(parentId, node));
  });

  map.forEach(children => {
    children.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.designation.name.localeCompare(b.designation.name);
    });
  });
  return map;
}

export function groupEmployeesByDesignation(employees: ChartEmployee[]): Map<string, ChartEmployee[]> {
  const map = new Map<string, ChartEmployee[]>();
  employees.forEach(emp => {
    if (!emp.id || emp.isActive === false || isInactiveWorkforceStatus(emp.status)) return;
    const key = emp.designationId || "_none";
    const list = map.get(key) ?? [];
    list.push(emp);
    map.set(key, list);
  });
  map.forEach(list => {
    list.sort((a, b) => a.fullName.localeCompare(b.fullName));
  });
  return map;
}

export function countEmployeesInTree(
  nodes: DesignationHierarchyNode[],
  employeesByDesignation: Map<string, ChartEmployee[]>
): number {
  const ids = new Set(nodes.map(node => node.designation.id));
  let count = 0;
  ids.forEach(id => {
    count += employeesByDesignation.get(id)?.length ?? 0;
  });
  return count;
}

export function getEmployeesOutsideTree(
  nodes: DesignationHierarchyNode[],
  employees: ChartEmployee[]
): ChartEmployee[] {
  const ids = new Set(nodes.map(node => node.designation.id));
  return employees.filter(emp => {
    if (!emp.id || emp.isActive === false || isInactiveWorkforceStatus(emp.status)) return false;
    return !emp.designationId || !ids.has(emp.designationId);
  });
}

export function employmentStatusLabel(status?: string): string {
  const value = String(status || "Active");
  return value === "Separated" ? "Former" : value;
}
