import { useMemo } from "react";
import { useAuth } from "@hooks/useAuth";

const LEAVE_MANAGER_KEYS = [
  "leave.approve",
  "leave.view.team",
  "leave.policy.manage",
  "leave.balance.manage",
  "leaveTypes.create",
  "leaveTypes.update",
  "leaveTypes.deactivate"
];

const HR_HUB_KEYS = [
  "recruitmentDashboard.view",
  "jobs.view",
  "applications.view",
  "candidates.view",
  "interviews.view",
  "interviews.manage",
  "onboarding.view.team",
  "onboarding.view.all",
  "employee.view",
  "designation.tree.view",
  "leave.approve",
  "leave.view.team",
  "analytics.view",
  "userActivity.view",
  "leaveReports.view"
];

const WORK_HUB_KEYS = [
  "attendance.view.mine",
  "todos.view.mine",
  "leave.view.mine",
  "tasks.view",
  "tasks.timelogs.report.mine",
  "reviews.view.mine",
  "reviews.view.team",
  "points.view.mine",
  "onboarding.view.mine"
];

const SALES_HUB_KEYS = [
  "portalOverview.view",
  "sales.leads.view",
  "sales.leads.manage",
  "clients.view",
  "clients.viewAll",
  "ads.portfolios.view",
  "clientFeedbackDashboard.view"
];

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
    permissions,
    canViewPortalOverview: can("portalOverview.view"),
    canViewLeads: canAny(["sales.leads.view", "sales.leads.manage"]),
    canManageLeads: can("sales.leads.manage"),
    canManageFollowUps: can("sales.followUps.manage"),
    canCreateFollowUp: canAny(["sales.followUps.manage", "sales.leads.manage"]),
    canCompleteFollowUp: canAny(["sales.followUps.manage", "sales.leads.manage"]),
    canViewClients: canAny(["clients.view", "clients.viewAll"]),
    canCreateClients: can("clients.create"),
    canUpdateClients: can("clients.update"),
    canViewMarketing: can("ads.portfolios.view"),
    canViewClientFeedbackDashboard: can("clientFeedbackDashboard.view"),
    canViewSalesHub: canAny(SALES_HUB_KEYS),
    canViewJobs: can("jobs.view"),
    canViewApplications: can("applications.view"),
    canUpdateApplications: can("applications.update"),
    canViewCandidates: can("candidates.view"),
    canViewRecruitmentDashboard: can("recruitmentDashboard.view"),
    canViewInterviews: canAny(["interviews.view", "interviews.manage"]),
    canManageInterviews: can("interviews.manage"),
    canViewLeaveManagement: canAny(LEAVE_MANAGER_KEYS),
    canApproveLeave: can("leave.approve"),
    canViewEmployees: can("employee.view"),
    canViewDesignationTree: can("designation.tree.view"),
    canViewOnboardingTeam: canAny(["onboarding.view.team", "onboarding.view.all"]),
    canViewOnboardingMine: can("onboarding.view.mine"),
    canViewLeaveReports: can("leaveReports.view"),
    canViewAnalytics: can("analytics.view"),
    canViewUserActivity: can("userActivity.view"),
    canViewHrHub: canAny(HR_HUB_KEYS),
    canViewAttendance: can("attendance.view.mine"),
    canViewDailyTodo: can("todos.view.mine"),
    canViewMyLeaves: can("leave.view.mine"),
    canViewTasks: can("tasks.view"),
    canViewTimesheets: can("tasks.timelogs.report.mine"),
    canViewMyReviews: can("reviews.view.mine"),
    canViewTeamReviews: can("reviews.view.team"),
    canViewMyPoints: can("points.view.mine"),
    canViewWorkHub: canAny(WORK_HUB_KEYS)
  };
}
