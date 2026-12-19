import type { MobileStackRoute } from "@navigation/routes";

export interface HubMenuItem {
  id: string;
  label: string;
  permission?: string;
  permissions?: string[];
  icon: string;
  route: MobileStackRoute;
  routeParams?: Record<string, string>;
}

export const SALES_HUB_ITEMS: HubMenuItem[] = [
  {
    id: "booked-meeting-activity",
    label: "Booked meeting activity",
    permissions: ["sales.followUps.manage", "sales.leads.view", "sales.leads.manage", "sales.dashboard.view"],
    icon: "calendar-outline",
    route: "BookedMeetingDashboard"
  },
  {
    id: "sales-leads",
    label: "Leads (SPANCO)",
    permissions: ["sales.leads.view", "sales.leads.manage"],
    icon: "people-outline",
    route: "SalesLeadsList"
  },
  {
    id: "sales-on-site-visits",
    label: "On-site visits",
    permissions: [
      "sales.visits.view",
      "sales.activity.viewAll",
      "sales.leads.view",
      "sales.leads.manage",
      "sales.followUps.manage"
    ],
    icon: "map-outline",
    route: "SalesOnSiteVisits"
  },
  {
    id: "sales-proposals",
    label: "Proposals",
    permissions: ["sales.proposals.view", "sales.proposals.create"],
    icon: "document-text-outline",
    route: "ProposalsList"
  },
  {
    id: "products",
    label: "Products",
    permission: "products.view",
    icon: "pricetags-outline",
    route: "ProductsList"
  },
  {
    id: "quotations",
    label: "Quotations",
    permission: "quotations.view",
    icon: "document-attach-outline",
    route: "QuotationsList"
  },
  {
    id: "sales-orders",
    label: "Sales orders",
    permission: "orders.view",
    icon: "cart-outline",
    route: "SalesOrdersList"
  },
  {
    id: "clients",
    label: "Clients",
    permissions: ["clients.view", "clients.viewAll"],
    icon: "business-outline",
    route: "ClientsList"
  },
  {
    id: "marketing",
    label: "Marketing",
    permission: "ads.portfolios.view",
    icon: "megaphone-outline",
    route: "MarketingPortfolios"
  },
  {
    id: "client-feedback-dashboard",
    label: "Client Feedback",
    permission: "clientFeedbackDashboard.view",
    icon: "chatbubble-ellipses-outline",
    route: "ClientFeedbackDashboard"
  }
];

export const HR_HUB_ITEMS: HubMenuItem[] = [
  {
    id: "recruitment-dashboard",
    label: "Recruitment Dashboard",
    permission: "recruitmentDashboard.view",
    icon: "bar-chart-outline",
    route: "RecruitmentDashboard"
  },
  {
    id: "jobs",
    label: "Jobs",
    permission: "jobs.view",
    icon: "briefcase-outline",
    route: "JobsList"
  },
  {
    id: "applications",
    label: "Applications",
    permission: "applications.view",
    icon: "document-text-outline",
    route: "ApplicationsList"
  },
  {
    id: "candidates",
    label: "Candidates",
    permission: "candidates.view",
    icon: "person-outline",
    route: "CandidatesList"
  },
  {
    id: "interviews",
    label: "Interviews",
    permissions: ["interviews.view", "interviews.manage"],
    icon: "calendar-outline",
    route: "InterviewsList"
  },
  {
    id: "leave-management",
    label: "Leave Management",
    permissions: [
      "leave.approve",
      "leave.view.team",
      "leave.policy.manage",
      "leave.balance.manage"
    ],
    icon: "calendar-number-outline",
    route: "LeaveManagement"
  },
  {
    id: "my-payslips",
    label: "My Payslips",
    permission: "payroll.payslips.view.mine",
    icon: "cash-outline",
    route: "MyPayslipsScreen"
  },
  {
    id: "employees",
    label: "Employees",
    permission: "employee.view",
    icon: "people-outline",
    route: "EmployeesList"
  },
  {
    id: "designation-hierarchy",
    label: "Designation Hierarchy",
    permission: "designation.tree.view",
    icon: "git-network-outline",
    route: "DesignationHierarchy"
  },
  {
    id: "intern-onboarding-team",
    label: "Intern Onboarding",
    permissions: ["onboarding.view.team", "onboarding.view.all"],
    icon: "rocket-outline",
    route: "InternOnboardingTeam"
  },
  {
    id: "leave-reports",
    label: "Leave Reports",
    permission: "leaveReports.view",
    icon: "reader-outline",
    route: "LeaveReports"
  },
  {
    id: "analytics",
    label: "Analytics",
    permission: "analytics.view",
    icon: "analytics-outline",
    route: "AnalyticsSummary"
  },
  {
    id: "user-activity",
    label: "User Activity",
    permission: "userActivity.view",
    icon: "pulse-outline",
    route: "UserActivitySummary"
  }
];

export const WORK_HUB_ITEMS: HubMenuItem[] = [
  {
    id: "attendance",
    label: "Attendance",
    permission: "attendance.view.mine",
    icon: "finger-print-outline",
    route: "AttendanceScreen"
  },
  {
    id: "daily-todo",
    label: "Daily Todo",
    permission: "todos.view.mine",
    icon: "checkmark-circle-outline",
    route: "DailyTodoScreen"
  },
  {
    id: "my-leaves",
    label: "My Leaves",
    permission: "leave.view.mine",
    icon: "calendar-outline",
    route: "MyLeavesScreen"
  },
  {
    id: "tasks",
    label: "Tasks",
    permission: "tasks.view",
    icon: "clipboard-outline",
    route: "TasksList"
  },
  {
    id: "chat",
    label: "Chat",
    permission: "chat.use",
    icon: "chatbubbles-outline",
    route: "ChatList"
  },
  {
    id: "policies",
    label: "Policies",
    permissions: [
      "policies.view",
      "policies.create",
      "policies.update",
      "policies.replace",
      "policies.opens.view",
      "policies.delete",
      "policies.manage"
    ],
    icon: "document-text-outline",
    route: "PoliciesScreen"
  },
  {
    id: "timesheets",
    label: "Timesheets",
    permission: "tasks.timelogs.report.mine",
    icon: "time-outline",
    route: "TimesheetsScreen"
  },
  {
    id: "my-reviews",
    label: "My Reviews",
    permission: "reviews.view.mine",
    icon: "document-outline",
    route: "MyReviewsScreen"
  },
  {
    id: "team-reviews",
    label: "Team Reviews",
    permission: "reviews.view.team",
    icon: "people-circle-outline",
    route: "TeamReviewsScreen"
  },
  {
    id: "my-points",
    label: "My Points",
    permission: "points.view.mine",
    icon: "trophy-outline",
    route: "MyPointsScreen"
  },
  {
    id: "my-intern-onboarding",
    label: "My Program",
    permission: "onboarding.view.mine",
    icon: "rocket-outline",
    route: "MyInternOnboarding"
  }
];

export function isHubItemVisible(
  item: HubMenuItem,
  can: (permission: string) => boolean,
  canAny: (keys: string[]) => boolean
): boolean {
  if (item.permissions != null && item.permissions.length > 0) {
    return canAny(item.permissions);
  }
  if (item.permission != null && item.permission !== "") {
    return can(item.permission);
  }
  return false;
}
