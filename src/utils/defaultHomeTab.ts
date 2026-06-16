import type { MainTabParamList } from "@navigation/AppNavigator";

/** First tab after login — Home when any module permission exists, otherwise Profile only. */
export function getDefaultHomeTab(
  hasAnyMenuAccess: boolean
): keyof MainTabParamList {
  if (hasAnyMenuAccess) return "HomeTab";
  return "ProfileTab";
}
