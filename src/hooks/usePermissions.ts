import { useMemo } from "react";
import { useAuth } from "@hooks/useAuth";

export function usePermissions() {
  const { user } = useAuth();

  const permissions = useMemo(
    () => new Set(user?.permissions ?? []),
    [user?.permissions]
  );

  const can = (permission: string): boolean => permissions.has(permission);

  const canAny = (keys: string[]): boolean => keys.some(key => permissions.has(key));

  return {
    can,
    canAny,
    canViewPortalOverview: can("portalOverview.view"),
    canViewLeads: canAny(["sales.leads.view", "sales.leads.manage"]),
    canManageLeads: can("sales.leads.manage"),
    canManageFollowUps: can("sales.followUps.manage"),
    canCreateFollowUp: canAny(["sales.followUps.manage", "sales.leads.manage"]),
    canCompleteFollowUp: canAny(["sales.followUps.manage", "sales.leads.manage"])
  };
}
