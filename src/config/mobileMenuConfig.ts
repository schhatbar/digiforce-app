/**
 * Mobile menu entries mirror web sidebar ([menuConfig.js]) permissions.
 * Set `implemented: true` only when the screen exists in digiforce-app.
 */
import type { MobileStackRoute } from "@navigation/routes";

export interface MobileMenuItem {
  id: string;
  label: string;
  sectionId: string;
  sectionTitle: string | null;
  permission?: string;
  permissions?: string[];
  icon: string;
  implemented: boolean;
  route?: MobileStackRoute;
}

export const MOBILE_MODULE_UNAVAILABLE_MESSAGE =
  "This module is not available on the mobile app yet. Please contact your administrator for assistance.";

export const MOBILE_MENU_ITEMS: MobileMenuItem[] = [
  {
    id: "portal-overview",
    label: "Portal overview",
    sectionId: "dashboard",
    sectionTitle: null,
    permission: "portalOverview.view",
    icon: "grid-outline",
    implemented: true,
    route: "PortalOverview"
  },
  {
    id: "booked-meeting-activity",
    label: "Booked meeting activity",
    sectionId: "dashboard",
    sectionTitle: null,
    permissions: ["sales.followUps.manage", "sales.leads.view", "sales.dashboard.view"],
    icon: "calendar-outline",
    implemented: true,
    route: "BookedMeetingDashboard"
  },
  {
    id: "recruitment-dashboard",
    label: "Recruitment Dashboard",
    sectionId: "dashboard",
    sectionTitle: null,
    permission: "recruitmentDashboard.view",
    icon: "bar-chart-outline",
    implemented: true,
    route: "RecruitmentDashboard"
  },
  {
    id: "sales-leads",
    label: "Leads",
    sectionId: "sales",
    sectionTitle: "Sales",
    permissions: ["sales.leads.view", "sales.leads.manage"],
    icon: "people-outline",
    implemented: true,
    route: "SalesLeadsList"
  },
  {
    id: "sales-proposals",
    label: "Proposals",
    sectionId: "sales",
    sectionTitle: "Sales",
    permission: "sales.proposals.view",
    icon: "document-text-outline",
    implemented: true,
    route: "ProposalsList"
  },
  {
    id: "products",
    label: "Products",
    sectionId: "sales",
    sectionTitle: "Sales",
    permission: "products.view",
    icon: "pricetags-outline",
    implemented: true,
    route: "ProductsList"
  },
  {
    id: "quotations",
    label: "Quotations",
    sectionId: "sales",
    sectionTitle: "Sales",
    permission: "quotations.view",
    icon: "document-attach-outline",
    implemented: true,
    route: "QuotationsList"
  },
  {
    id: "sales-orders",
    label: "Sales orders",
    sectionId: "sales",
    sectionTitle: "Sales",
    permission: "orders.view",
    icon: "cart-outline",
    implemented: true,
    route: "SalesOrdersList"
  },
  {
    id: "ovp",
    label: "Order verification (OVP)",
    sectionId: "sales",
    sectionTitle: "Sales",
    permission: "ovp.view",
    icon: "shield-checkmark-outline",
    implemented: false
  },
  {
    id: "department-tasks",
    label: "Department tasks",
    sectionId: "sales",
    sectionTitle: "Sales",
    permissions: ["operations.tasks.view.team", "operations.tasks.view.mine"],
    icon: "construct-outline",
    implemented: false
  },
  {
    id: "clients",
    label: "Clients",
    sectionId: "client_management",
    sectionTitle: "Client Management",
    permissions: ["clients.view", "clients.viewAll"],
    icon: "business-outline",
    implemented: true,
    route: "ClientsList"
  },
  {
    id: "marketing",
    label: "Marketing",
    sectionId: "client_management",
    sectionTitle: "Client Management",
    permission: "ads.portfolios.view",
    icon: "megaphone-outline",
    implemented: true,
    route: "MarketingPortfolios"
  },
  {
    id: "client-feedback-dashboard",
    label: "Client Feedback Dashboard",
    sectionId: "client_management",
    sectionTitle: "Client Management",
    permission: "clientFeedbackDashboard.view",
    icon: "chatbubble-ellipses-outline",
    implemented: true,
    route: "ClientFeedbackDashboard"
  },
  {
    id: "intern-onboarding-team",
    label: "Onboarding dashboard",
    sectionId: "intern_onboarding",
    sectionTitle: "Intern onboarding",
    permissions: ["onboarding.view.team", "onboarding.view.all"],
    icon: "rocket-outline",
    implemented: true,
    route: "InternOnboardingTeam"
  },
  {
    id: "my-intern-onboarding",
    label: "My program",
    sectionId: "intern_onboarding",
    sectionTitle: "Intern onboarding",
    permission: "onboarding.view.mine",
    icon: "rocket-outline",
    implemented: true,
    route: "MyInternOnboarding"
  },
  {
    id: "jobs",
    label: "Jobs",
    sectionId: "recruitment",
    sectionTitle: "Recruitment",
    permission: "jobs.view",
    icon: "briefcase-outline",
    implemented: true,
    route: "JobsList"
  },
  {
    id: "applications",
    label: "Applications",
    sectionId: "recruitment",
    sectionTitle: "Recruitment",
    permission: "applications.view",
    icon: "document-text-outline",
    implemented: true,
    route: "ApplicationsList"
  },
  {
    id: "candidates",
    label: "Candidates",
    sectionId: "recruitment",
    sectionTitle: "Recruitment",
    permission: "candidates.view",
    icon: "person-outline",
    implemented: true,
    route: "CandidatesList"
  },
  {
    id: "interviews",
    label: "Interviews",
    sectionId: "scheduling",
    sectionTitle: "Scheduling",
    permissions: ["interviews.view", "interviews.manage"],
    icon: "calendar-outline",
    implemented: true,
    route: "InterviewsList"
  },
  {
    id: "leave-management",
    label: "Leave Management",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permissions: [
      "leave.approve",
      "leave.view.team",
      "leave.policy.manage",
      "leave.balance.manage"
    ],
    icon: "calendar-number-outline",
    implemented: true,
    route: "LeaveManagement"
  },
  {
    id: "analytics",
    label: "Analytics",
    sectionId: "reports",
    sectionTitle: "Reports",
    permission: "analytics.view",
    icon: "analytics-outline",
    implemented: true,
    route: "AnalyticsSummary"
  },
  {
    id: "user-activity",
    label: "User Activity",
    sectionId: "reports",
    sectionTitle: "Reports",
    permission: "userActivity.view",
    icon: "pulse-outline",
    implemented: true,
    route: "UserActivitySummary"
  },
  {
    id: "leave-reports",
    label: "Leave Reports",
    sectionId: "reports",
    sectionTitle: "Reports",
    permission: "leaveReports.view",
    icon: "reader-outline",
    implemented: true,
    route: "LeaveReports"
  },
  {
    id: "daily-todo",
    label: "Daily Todo",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "todos.view.mine",
    icon: "checkmark-circle-outline",
    implemented: true,
    route: "DailyTodoScreen"
  },
  {
    id: "chat",
    label: "Chat",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "chat.use",
    icon: "chatbubbles-outline",
    implemented: true,
    route: "ChatList"
  },
  {
    id: "tasks",
    label: "Tasks",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "tasks.view",
    icon: "clipboard-outline",
    implemented: true,
    route: "TasksList"
  },
  {
    id: "policies",
    label: "Policies",
    sectionId: "work_management",
    sectionTitle: "Work Management",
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
    implemented: true,
    route: "PoliciesScreen"
  },
  {
    id: "timesheets",
    label: "Timesheets",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "tasks.timelogs.report.mine",
    icon: "time-outline",
    implemented: true,
    route: "TimesheetsScreen"
  },
  {
    id: "attendance",
    label: "Attendance",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "attendance.view.mine",
    icon: "finger-print-outline",
    implemented: true,
    route: "AttendanceScreen"
  },
  {
    id: "my-leaves",
    label: "My Leaves",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "leave.view.mine",
    icon: "calendar-outline",
    implemented: true,
    route: "MyLeavesScreen"
  },
  {
    id: "my-reviews",
    label: "My Reviews",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "reviews.view.mine",
    icon: "document-outline",
    implemented: true,
    route: "MyReviewsScreen"
  },
  {
    id: "my-points",
    label: "My Points",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "points.view.mine",
    icon: "trophy-outline",
    implemented: true,
    route: "MyPointsScreen"
  },
  {
    id: "team-reviews",
    label: "Team Reviews",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "reviews.view.team",
    icon: "people-circle-outline",
    implemented: true,
    route: "TeamReviewsScreen"
  },
  {
    id: "employees",
    label: "Employees",
    sectionId: "employee_management",
    sectionTitle: "Employee Management",
    permission: "employee.view",
    icon: "people-outline",
    implemented: true,
    route: "EmployeesList"
  },
  {
    id: "designation-hierarchy",
    label: "Designation Hierarchy",
    sectionId: "employee_management",
    sectionTitle: "Employee Management",
    permission: "designation.tree.view",
    icon: "git-network-outline",
    implemented: true,
    route: "DesignationHierarchy"
  },
  {
    id: "all-daily-todos",
    label: "All daily todos",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "todos.view.all",
    icon: "checkmark-done-outline",
    implemented: false
  },
  {
    id: "aptitude-tests",
    label: "Aptitude tests",
    sectionId: "placement",
    sectionTitle: "Placement",
    permission: "aptitude.tests.view",
    icon: "school-outline",
    implemented: false
  },
  {
    id: "users",
    label: "Users",
    sectionId: "admin",
    sectionTitle: "Admin",
    permission: "users.view",
    icon: "person-add-outline",
    implemented: false
  },
  {
    id: "roles-permissions",
    label: "Roles & Permissions",
    sectionId: "admin",
    sectionTitle: "Admin",
    permission: "rbac.manage",
    icon: "shield-checkmark-outline",
    implemented: false
  },
  {
    id: "configurations",
    label: "Configurations",
    sectionId: "admin",
    sectionTitle: "Admin",
    permission: "config.view",
    icon: "options-outline",
    implemented: false
  }
];

export function isMobileMenuItemVisible(
  item: MobileMenuItem,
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
