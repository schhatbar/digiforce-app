import type { RbacRole, User } from "@types/domain";

type RawRole = {
  id?: string;
  _id?: string;
  name?: string;
  code?: string;
  isActive?: boolean;
};

type RawUser = {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  role?: string;
  roles?: RawRole[];
  avatarUrl?: string | null;
  permissions?: string[];
};

function mapRoles(rawRoles: RawRole[] | undefined): RbacRole[] | undefined {
  if (!Array.isArray(rawRoles) || rawRoles.length === 0) return undefined;

  const roles: RbacRole[] = [];
  for (const role of rawRoles) {
    const id = role.id ?? role._id;
    if (id == null) continue;
    roles.push({
      id: String(id),
      name: role.name,
      code: role.code,
      isActive: role.isActive
    });
  }

  return roles.length > 0 ? roles : undefined;
}

export function mapApiUser(raw: RawUser): User {
  const id = raw.id ?? raw._id;
  if (!id || !raw.name || !raw.email || !raw.role) {
    throw new Error("Incomplete user profile from API");
  }

  return {
    id: String(id),
    name: raw.name,
    email: raw.email,
    role: raw.role as User["role"],
    roles: mapRoles(raw.roles),
    avatarUrl: raw.avatarUrl ?? null,
    permissions: Array.isArray(raw.permissions) ? raw.permissions : []
  };
}
