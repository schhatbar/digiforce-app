/**
 * Mobile menu entries mirror web sidebar ([menuConfig.js]) permissions.
 * Set `implemented: true` only when the screen exists in hr-review-app.
 */
export type MobileStackRoute = "PortalOverview" | "SalesLeadsList";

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
  // Dashboard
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
    id: "recruitment-dashboard",
    label: "Recruitment Dashboard",
    sectionId: "dashboard",
    sectionTitle: null,
    permission: "recruitmentDashboard.view",
    icon: "bar-chart-outline",
    implemented: false
  },
  // Sales
  {
    id: "sales-leads",
    label: "Leads (SPANCO)",
    sectionId: "sales",
    sectionTitle: "Sales",
    permissions: ["sales.leads.view", "sales.leads.manage"],
    icon: "people-outline",
    implemented: true,
    route: "SalesLeadsList"
  },
  // Intern onboarding
  {
    id: "intern-onboarding-team",
    label: "Onboarding dashboard",
    sectionId: "intern_onboarding",
    sectionTitle: "Intern onboarding",
    permissions: ["onboarding.view.team", "onboarding.view.all"],
    icon: "rocket-outline",
    implemented: false
  },
  {
    id: "my-intern-onboarding",
    label: "My program",
    sectionId: "intern_onboarding",
    sectionTitle: "Intern onboarding",
    permission: "onboarding.view.mine",
    icon: "rocket-outline",
    implemented: false
  },
  // Recruitment
  {
    id: "jobs",
    label: "Jobs",
    sectionId: "recruitment",
    sectionTitle: "Recruitment",
    permission: "jobs.view",
    icon: "briefcase-outline",
    implemented: false
  },
  {
    id: "applications",
    label: "Applications",
    sectionId: "recruitment",
    sectionTitle: "Recruitment",
    permission: "applications.view",
    icon: "document-text-outline",
    implemented: false
  },
  {
    id: "candidates",
    label: "Candidates",
    sectionId: "recruitment",
    sectionTitle: "Recruitment",
    permission: "candidates.view",
    icon: "person-outline",
    implemented: false
  },
  // Scheduling
  {
    id: "interviews",
    label: "Interviews",
    sectionId: "scheduling",
    sectionTitle: "Scheduling",
    permission: "interviews.view",
    icon: "calendar-outline",
    implemented: false
  },
  // Client management
  {
    id: "clients",
    label: "Clients",
    sectionId: "client_management",
    sectionTitle: "Client Management",
    permission: "clients.view",
    icon: "business-outline",
    implemented: false
  },
  {
    id: "marketing",
    label: "Marketing",
    sectionId: "client_management",
    sectionTitle: "Client Management",
    permission: "ads.portfolios.view",
    icon: "megaphone-outline",
    implemented: false
  },
  {
    id: "client-feedback-dashboard",
    label: "Client Feedback Dashboard",
    sectionId: "client_management",
    sectionTitle: "Client Management",
    permission: "clientFeedbackDashboard.view",
    icon: "chatbubble-ellipses-outline",
    implemented: false
  },
  // Reports
  {
    id: "analytics",
    label: "Analytics",
    sectionId: "reports",
    sectionTitle: "Reports",
    permission: "analytics.view",
    icon: "analytics-outline",
    implemented: false
  },
  {
    id: "user-activity",
    label: "User Activity",
    sectionId: "reports",
    sectionTitle: "Reports",
    permission: "userActivity.view",
    icon: "pulse-outline",
    implemented: false
  },
  {
    id: "leave-reports",
    label: "Leave Reports",
    sectionId: "reports",
    sectionTitle: "Reports",
    permission: "leaveReports.view",
    icon: "reader-outline",
    implemented: false
  },
  // Work management
  {
    id: "daily-todo",
    label: "Daily Todo",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "todos.view.mine",
    icon: "checkmark-circle-outline",
    implemented: false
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
    id: "tasks",
    label: "Tasks",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "tasks.view",
    icon: "clipboard-outline",
    implemented: false
  },
  {
    id: "timesheets",
    label: "Timesheets",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "tasks.timelogs.report.mine",
    icon: "time-outline",
    implemented: false
  },
  {
    id: "attendance",
    label: "Attendance",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "attendance.view.mine",
    icon: "finger-print-outline",
    implemented: false
  },
  {
    id: "my-leaves",
    label: "My Leaves",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "leave.view.mine",
    icon: "calendar-outline",
    implemented: false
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
      "leave.balance.manage",
      "leaveTypes.create",
      "leaveTypes.update",
      "leaveTypes.deactivate"
    ],
    icon: "calendar-number-outline",
    implemented: false
  },
  {
    id: "my-reviews",
    label: "My Reviews",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "reviews.view.mine",
    icon: "document-outline",
    implemented: false
  },
  {
    id: "my-points",
    label: "My Points",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "points.view.mine",
    icon: "trophy-outline",
    implemented: false
  },
  {
    id: "team-reviews",
    label: "Team Reviews",
    sectionId: "work_management",
    sectionTitle: "Work Management",
    permission: "reviews.view.team",
    icon: "people-circle-outline",
    implemented: false
  },
  // Employee management
  {
    id: "employees",
    label: "Employees",
    sectionId: "employee_management",
    sectionTitle: "Employee Management",
    permission: "employee.view",
    icon: "people-outline",
    implemented: false
  },
  {
    id: "designation-hierarchy",
    label: "Designation Hierarchy",
    sectionId: "employee_management",
    sectionTitle: "Employee Management",
    permission: "designation.tree.view",
    icon: "git-network-outline",
    implemented: false
  },
  // Placement
  {
    id: "aptitude-tests",
    label: "Aptitude tests",
    sectionId: "placement",
    sectionTitle: "Placement",
    permission: "aptitude.tests.view",
    icon: "school-outline",
    implemented: false
  },
  // Admin (web-only for now — still show pending card if user has permission)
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
