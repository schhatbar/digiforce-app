import type { MainTabParamList } from "@navigation/routes";

interface DefaultTabOptions {
  canViewSalesHub?: boolean;
  canViewHrHub?: boolean;
  canViewWorkHub?: boolean;
}

/** First tab after login — Home when any module permission exists, otherwise Profile only. */
export function getDefaultHomeTab(
  hasAnyMenuAccess: boolean,
  hubs?: DefaultTabOptions
): keyof MainTabParamList {
  if (!hasAnyMenuAccess) return "ProfileTab";
  if (hubs?.canViewSalesHub) return "SalesTab";
  if (hubs?.canViewWorkHub) return "WorkTab";
  if (hubs?.canViewHrHub) return "HrTab";
  return "HomeTab";
}
