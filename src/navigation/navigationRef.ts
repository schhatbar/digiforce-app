import { createNavigationContainerRef } from "@react-navigation/native";
import type { RootStackParamList } from "@navigation/routes";

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToLeadFromNotification(leadId: string, attempt = 0): void {
  if (!leadId) return;
  if (navigationRef.isReady()) {
    navigationRef.navigate("LeadDetail", { leadId });
    return;
  }
  if (attempt < 30) {
    setTimeout(() => navigateToLeadFromNotification(leadId, attempt + 1), 100);
  }
}
