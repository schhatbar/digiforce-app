import { navigationRef } from "@navigation/navigationRef";
import type { AppNotification } from "@api/notificationsApi";

export type InboxTarget =
  | { name: "LeadDetail"; params: { leadId: string } }
  | { name: "ClientDetail"; params: { clientId: string } }
  | { name: "ProposalDetail"; params: { proposalId: string } }
  | { name: "TaskDetail"; params: { taskId: string } }
  | { name: "ChatChannel"; params: { channelId: string } }
  | { name: "ChatThread"; params: { channelId: string; rootId: string } }
  | { name: "InterviewDetail"; params: { interviewId: string } }
  | { name: "ReviewDetail"; params: { reviewId: string } }
  | { name: "PortfolioDetail"; params: { portfolioId: string } }
  | { name: "MarketingPortfolios" }
  | { name: "MyLeavesScreen" }
  | { name: "SalesLeadsList" }
  | { name: "NotificationsList" }
  | { name: "Main"; params: { screen: "ProfileTab" } };

function metaString(
  meta: Record<string, unknown> | null | undefined,
  key: string
): string | null {
  const value = meta?.[key];
  if (value == null || value === "") return null;
  return String(value);
}

function validId(value: string | null | undefined): string | null {
  const id = String(value ?? "").trim();
  return id.length > 0 ? id : null;
}

export function getNotificationInboxTarget(n: AppNotification | null | undefined): InboxTarget | null {
  if (!n) return null;
  const rid = validId(n.referenceId);
  const model = String(n.referenceModel ?? "");
  const meta = n.meta ?? null;
  const metaLeadId = validId(metaString(meta, "leadId") ?? metaString(meta, "lead"));
  const metaClientId = validId(metaString(meta, "clientId") ?? metaString(meta, "client"));
  const type = String(n.type ?? "");

  if (model === "Lead" || model === "SalesLead") {
    if (rid) return { name: "LeadDetail", params: { leadId: rid } };
  }
  if (model === "Client") {
    if (rid) return { name: "ClientDetail", params: { clientId: rid } };
  }
  if (model === "SalesFollowUp") {
    if (metaLeadId) return { name: "LeadDetail", params: { leadId: metaLeadId } };
    if (metaClientId) return { name: "ClientDetail", params: { clientId: metaClientId } };
  }
  if (model === "Proposal" && rid) {
    return { name: "ProposalDetail", params: { proposalId: rid } };
  }
  if (model === "ChatMessage") {
    const channelId = validId(metaString(meta, "channelId"));
    const rootId = validId(metaString(meta, "threadRootId"));
    if (channelId && rootId) return { name: "ChatThread", params: { channelId, rootId } };
    if (channelId) return { name: "ChatChannel", params: { channelId } };
  }
  if (model === "Task" && rid) {
    return { name: "TaskDetail", params: { taskId: rid } };
  }
  if (model === "Interview" && rid) {
    return { name: "InterviewDetail", params: { interviewId: rid } };
  }
  if ((model === "Review" || model === "ReviewCycle") && rid) {
    return { name: "ReviewDetail", params: { reviewId: rid } };
  }
  if (model === "ClientFeedback") {
    if (metaClientId) return { name: "ClientDetail", params: { clientId: metaClientId } };
  }
  if (model === "LeaveRequest" || model === "LeaveBalance" || type.startsWith("LEAVE_")) {
    return { name: "MyLeavesScreen" };
  }
  if (model === "AdPortfolio" && rid) {
    return { name: "PortfolioDetail", params: { portfolioId: rid } };
  }

  if (type === "sales_lead_follow_up_due") {
    if (metaLeadId) return { name: "LeadDetail", params: { leadId: metaLeadId } };
    if (rid && (model === "Lead" || model === "SalesLead")) {
      return { name: "LeadDetail", params: { leadId: rid } };
    }
    if (metaClientId) return { name: "ClientDetail", params: { clientId: metaClientId } };
    if (rid && model === "Client") return { name: "ClientDetail", params: { clientId: rid } };
    return { name: "SalesLeadsList" };
  }
  if (type === "client_package_ending_soon" || type === "client_service_ending_soon") {
    if (metaClientId || rid) {
      return { name: "ClientDetail", params: { clientId: metaClientId ?? rid! } };
    }
  }
  if (type === "ads.balance") {
    if (rid) return { name: "PortfolioDetail", params: { portfolioId: rid } };
    return { name: "MarketingPortfolios" };
  }
  if (type === "review_action_overdue" && rid) {
    return { name: "ReviewDetail", params: { reviewId: rid } };
  }

  if (metaLeadId) return { name: "LeadDetail", params: { leadId: metaLeadId } };
  if (metaClientId) return { name: "ClientDetail", params: { clientId: metaClientId } };
  return null;
}

export function navigateInboxTarget(target: InboxTarget): void {
  if (!navigationRef.isReady()) return;
  switch (target.name) {
    case "LeadDetail":
      navigationRef.navigate("LeadDetail", target.params);
      return;
    case "ClientDetail":
      navigationRef.navigate("ClientDetail", target.params);
      return;
    case "ProposalDetail":
      navigationRef.navigate("ProposalDetail", target.params);
      return;
    case "TaskDetail":
      navigationRef.navigate("TaskDetail", target.params);
      return;
    case "ChatChannel":
      navigationRef.navigate("ChatChannel", target.params);
      return;
    case "ChatThread":
      navigationRef.navigate("ChatThread", target.params);
      return;
    case "InterviewDetail":
      navigationRef.navigate("InterviewDetail", target.params);
      return;
    case "ReviewDetail":
      navigationRef.navigate("ReviewDetail", target.params);
      return;
    case "PortfolioDetail":
      navigationRef.navigate("PortfolioDetail", target.params);
      return;
    case "MarketingPortfolios":
      navigationRef.navigate("MarketingPortfolios");
      return;
    case "MyLeavesScreen":
      navigationRef.navigate("MyLeavesScreen");
      return;
    case "SalesLeadsList":
      navigationRef.navigate("SalesLeadsList");
      return;
    case "NotificationsList":
      navigationRef.navigate("NotificationsList");
      return;
    case "Main":
      navigationRef.navigate("Main", target.params);
      return;
    default:
      break;
  }
}

export function navigateToNotificationsList(): void {
  navigateInboxTarget({ name: "NotificationsList" });
}

export function navigateToProfileTab(): void {
  navigateInboxTarget({ name: "Main", params: { screen: "ProfileTab" } });
}
