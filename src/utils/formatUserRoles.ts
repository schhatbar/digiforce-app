export interface RbacRoleRef {
  name?: string;
  code?: string;
}

export interface UserRoleSource {
  role?: string;
  roles?: Array<RbacRoleRef | string>;
}

export function getUserRoleLabels(user: UserRoleSource | null | undefined): string[] {
  const fromRbac = Array.isArray(user?.roles)
    ? user.roles
        .map(role => {
          if (role == null) return "";
          if (typeof role === "string") return role.trim();
          return String(role.name ?? role.code ?? "").trim();
        })
        .filter(Boolean)
    : [];

  if (fromRbac.length > 0) return fromRbac;
  if (user?.role != null && user.role !== "") return [String(user.role)];
  return [];
}

export function formatUserRoleLabels(user: UserRoleSource | null | undefined): string {
  const labels = getUserRoleLabels(user);
  return labels.length > 0 ? labels.join(", ") : "—";
}
