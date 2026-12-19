import React, { useMemo } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@hooks/useAuth";
import { usePermissions } from "@hooks/usePermissions";
import { useMobileMenu } from "@hooks/useMobileMenu";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoginScreen } from "@screens/LoginScreen";
import { NotificationsListScreen } from "@screens/NotificationsListScreen";
import { HomeScreen } from "@screens/HomeScreen";
import { DashboardScreen } from "@screens/DashboardScreen";
import { ApplicationDetailsScreen } from "@screens/ApplicationDetailsScreen";
import { ApplicationsListScreen } from "@screens/ApplicationsListScreen";
import { ProfileScreen } from "@screens/ProfileScreen";
import { SalesLeadsListScreen } from "@screens/SalesLeadsListScreen";
import { LeadDetailScreen } from "@screens/LeadDetailScreen";
import { CreateLeadScreen } from "@screens/CreateLeadScreen";
import { SalesHubScreen } from "@screens/sales/SalesHubScreen";
import { BookedMeetingDashboardScreen } from "@screens/sales/BookedMeetingDashboardScreen";
import { SalesOnSiteVisitsScreen } from "@screens/sales/SalesOnSiteVisitsScreen";
import { SalesVisitDetailScreen } from "@screens/sales/SalesVisitDetailScreen";
import { ClientsListScreen } from "@screens/sales/ClientsListScreen";
import { ClientDetailScreen } from "@screens/sales/ClientDetailScreen";
import { CreateClientScreen } from "@screens/sales/CreateClientScreen";
import { ClientFeedbackDashboardScreen } from "@screens/sales/ClientFeedbackDashboardScreen";
import { ProposalsListScreen } from "@screens/sales/ProposalsListScreen";
import { ProposalDetailScreen } from "@screens/sales/ProposalDetailScreen";
import { CreateEditProposalScreen } from "@screens/sales/CreateEditProposalScreen";
import { SendProposalScreen } from "@screens/sales/SendProposalScreen";
import { ProductsListScreen } from "@screens/sales/ProductsListScreen";
import { ProductDetailScreen } from "@screens/sales/ProductDetailScreen";
import { QuotationsListScreen } from "@screens/sales/QuotationsListScreen";
import { QuotationDetailScreen } from "@screens/sales/QuotationDetailScreen";
import { CreateQuotationScreen } from "@screens/sales/CreateQuotationScreen";
import { SalesOrdersListScreen } from "@screens/sales/SalesOrdersListScreen";
import { SalesOrderDetailScreen } from "@screens/sales/SalesOrderDetailScreen";
import { MarketingPortfoliosScreen } from "@screens/sales/MarketingPortfoliosScreen";
import { PortfolioDetailScreen } from "@screens/sales/PortfolioDetailScreen";
import { HrHubScreen } from "@screens/hr/HrHubScreen";
import { JobsListScreen } from "@screens/hr/JobsListScreen";
import { JobDetailScreen } from "@screens/hr/JobDetailScreen";
import { CandidatesListScreen } from "@screens/hr/CandidatesListScreen";
import { CandidateDetailScreen } from "@screens/hr/CandidateDetailScreen";
import { RecruitmentDashboardScreen } from "@screens/hr/RecruitmentDashboardScreen";
import { InterviewsListScreen } from "@screens/hr/InterviewsListScreen";
import { InterviewDetailScreen } from "@screens/hr/InterviewDetailScreen";
import { ScheduleInterviewScreen } from "@screens/hr/ScheduleInterviewScreen";
import { LeaveManagementScreen } from "@screens/hr/LeaveManagementScreen";
import { EmployeesListScreen } from "@screens/hr/EmployeesListScreen";
import { EmployeeDetailScreen } from "@screens/hr/EmployeeDetailScreen";
import { DesignationHierarchyScreen } from "@screens/hr/DesignationHierarchyScreen";
import { InternOnboardingTeamScreen } from "@screens/hr/InternOnboardingTeamScreen";
import { InternOnboardingDetailScreen } from "@screens/hr/InternOnboardingDetailScreen";
import {
  AnalyticsSummaryScreen,
  LeaveReportsScreen,
  UserActivitySummaryScreen
} from "@screens/hr/HrReportsScreens";
import { WorkHubScreen } from "@screens/work/WorkHubScreen";
import { AttendanceScreen } from "@screens/work/AttendanceScreen";
import { DailyTodoScreen } from "@screens/work/DailyTodoScreen";
import { MyLeavesScreen } from "@screens/work/MyLeavesScreen";
import { MyPayslipsScreen } from "@screens/hr/MyPayslipsScreen";
import { TasksListScreen } from "@screens/work/TasksListScreen";
import { ChatListScreen } from "@screens/chat/ChatListScreen";
import { ChatChannelScreen } from "@screens/chat/ChatChannelScreen";
import { ChatThreadScreen } from "@screens/chat/ChatThreadScreen";
import { ChatNewScreen } from "@screens/chat/ChatNewScreen";
import { PoliciesScreen } from "@screens/work/PoliciesScreen";
import { TimesheetsScreen } from "@screens/work/TimesheetsScreen";
import { MyReviewsScreen } from "@screens/work/MyReviewsScreen";
import { TeamReviewsScreen } from "@screens/work/TeamReviewsScreen";
import { ReviewDetailScreen } from "@screens/work/ReviewDetailScreen";
import { TaskDetailScreen } from "@screens/work/TaskDetailScreen";
import { MyPointsScreen } from "@screens/work/MyPointsScreen";
import { MyInternOnboardingScreen } from "@screens/work/MyInternOnboardingScreen";
import { getDefaultHomeTab } from "@utils/defaultHomeTab";
import type { MainTabParamList, RootStackParamList } from "@navigation/routes";
import { AppDrawerProvider } from "@hooks/useAppDrawer";
import { AppDrawer } from "@components/drawer/AppDrawer";
import { FloatingTabBar } from "@components/navigation/FloatingTabBar";
import { useAppTheme } from "@hooks/useAppTheme";

export type { MainTabParamList, RootStackParamList };

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

type TabIconName = keyof typeof Ionicons.glyphMap;

function tabIcon(name: TabIconName) {
  return ({ color, size }: { color: string; size: number }) => (
    <Ionicons name={name} size={size} color={color} />
  );
}

const MainTabs: React.FC = () => {
  const { hasAnyMenuAccess } = useMobileMenu();
  const {
    canViewSalesHub,
    canViewHrHub,
    canViewWorkHub
  } = usePermissions();
  const { insets } = useLayoutInsets();
  const { theme } = useAppTheme();

  const initialRouteName = useMemo(
    () => getDefaultHomeTab(hasAnyMenuAccess, { canViewSalesHub, canViewHrHub, canViewWorkHub }),
    [hasAnyMenuAccess, canViewSalesHub, canViewHrHub, canViewWorkHub]
  );

  return (
    <AppDrawerProvider>
      <View style={[styles.mainTabs, { backgroundColor: theme.colors.surface }]}>
        <Tab.Navigator
          initialRouteName={initialRouteName}
          tabBar={props => <FloatingTabBar {...props} />}
          screenOptions={{
            headerShown: true,
            headerStatusBarHeight: insets.top,
            headerStyle: {
              backgroundColor: theme.colors.surface,
              elevation: 0,
              shadowOpacity: 0,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: theme.colors.border
            },
            headerTitleStyle: {
              fontWeight: "700",
              fontSize: 18,
              color: theme.colors.text
            },
            tabBarActiveTintColor: theme.colors.primary,
            tabBarInactiveTintColor: theme.colors.text,
            sceneStyle: {
              backgroundColor: theme.colors.background
            }
          }}
        >
        {hasAnyMenuAccess ? (
          <Tab.Screen
            name="HomeTab"
            component={HomeScreen}
            options={{
              title: "Home",
              headerShown: false,
              tabBarIcon: tabIcon("home-outline"),
              tabBarLabel: "Home"
            }}
          />
        ) : null}
        {canViewSalesHub ? (
          <Tab.Screen
            name="SalesTab"
            component={SalesHubScreen}
            options={{
              title: "Sales",
              headerShown: false,
              tabBarIcon: tabIcon("trending-up-outline"),
              tabBarLabel: "Sales"
            }}
          />
        ) : null}
        {canViewWorkHub ? (
          <Tab.Screen
            name="WorkTab"
            component={WorkHubScreen}
            options={{
              title: "Work",
              headerShown: false,
              tabBarIcon: tabIcon("briefcase-outline"),
              tabBarLabel: "Work"
            }}
          />
        ) : null}
        {canViewHrHub ? (
          <Tab.Screen
            name="HrTab"
            component={HrHubScreen}
            options={{
              title: "HR",
              headerShown: false,
              tabBarIcon: tabIcon("people-outline"),
              tabBarLabel: "HR"
            }}
          />
        ) : null}
        <Tab.Screen
          name="ProfileTab"
          component={ProfileScreen}
          options={{
            title: "Profile",
            headerShown: false,
            tabBarIcon: tabIcon("person-circle-outline"),
            tabBarLabel: "Profile"
          }}
        />
        </Tab.Navigator>
        <AppDrawer />
      </View>
    </AppDrawerProvider>
  );
};

function stackScreen(
  name: keyof RootStackParamList,
  component: React.ComponentType,
  title: string,
  headerShown = true,
  colors: { surface: string; primary: string; text: string }
) {
  return (
    <RootStack.Screen
      key={name}
      name={name}
      component={component}
      options={{
        headerShown,
        title,
        headerBackTitle: "Back",
        headerStyle: {
          backgroundColor: colors.surface
        },
        headerShadowVisible: true,
        headerTintColor: colors.primary,
        headerTitleStyle: { fontWeight: "700", fontSize: 17, color: colors.text }
      }}
    />
  );
}

export const AppNavigator: React.FC = () => {
  const { user, initialized } = useAuth();
  const { theme } = useAppTheme();
  const {
    can,
    canViewPortalOverview,
    canViewLeads,
    canManageFollowUps,
    canManageLeads,
    canViewSalesVisits,
    canViewProposals,
    canCreateProposal,
    canUpdateProposal,
    canSendProposal,
    canViewProducts,
    canViewQuotations,
    canCreateQuotation,
    canViewSalesOrders,
    canViewClients,
    canCreateClients,
    canViewMarketing,
    canViewClientFeedbackDashboard,
    canViewApplications,
    canViewJobs,
    canViewCandidates,
    canViewRecruitmentDashboard,
    canViewInterviews,
    canCreateInterview,
    canViewLeaveManagement,
    canViewEmployees,
    canViewDesignationTree,
    canViewOnboardingTeam,
    canViewLeaveReports,
    canViewAnalytics,
    canViewUserActivity,
    canViewAttendance,
    canViewDailyTodo,
    canViewMyLeaves,
    canViewMyPayslips,
    canViewTasks,
    canUseChat,
    canViewPolicies,
    canViewTimesheets,
    canViewMyReviews,
    canViewTeamReviews,
    canViewMyPoints,
    canViewOnboardingMine
  } = usePermissions();

  const c = theme.colors;

  if (!initialized) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <View style={styles.bootCenter}>
          <ActivityIndicator color={c.primary} size="large" />
        </View>
      </ScreenLayout>
    );
  }

  const isAuthenticated = Boolean(user);
  const stack = (
    name: keyof RootStackParamList,
    component: React.ComponentType,
    title: string,
    headerShown = true
  ) => stackScreen(name, component, title, headerShown, c);

  return (
    <RootStack.Navigator
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: c.surface },
        headerTintColor: c.primary,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: c.background }
      }}
    >
      {!isAuthenticated ? (
        <RootStack.Screen name="Auth" component={LoginScreen} />
      ) : (
        <>
          <RootStack.Screen name="Main" component={MainTabs} />
          {stack("NotificationsList", NotificationsListScreen, "Notifications", false)}
          {canViewPortalOverview
            ? stack("PortalOverview", DashboardScreen, "Portal overview", false)
            : null}
          {canViewLeads || canManageFollowUps || can("sales.dashboard.view")
            ? stack("BookedMeetingDashboard", BookedMeetingDashboardScreen, "Booked meetings", false)
            : null}
          {canViewLeads ? (
            <>
              {stack("SalesLeadsList", SalesLeadsListScreen, "Sales Leads", false)}
              {stack("LeadDetail", LeadDetailScreen, "Lead details", true)}
              {canManageLeads ? stack("CreateLead", CreateLeadScreen, "New lead", true) : null}
            </>
          ) : null}
          {canViewSalesVisits || canViewLeads
            ? stack("SalesVisitDetail", SalesVisitDetailScreen, "Visit map", false)
            : null}
          {canViewSalesVisits
            ? stack("SalesOnSiteVisits", SalesOnSiteVisitsScreen, "On-site visits", false)
            : null}
          {canViewProposals ? (
            <>
              {stack("ProposalsList", ProposalsListScreen, "Proposals", false)}
              {stack("ProposalDetail", ProposalDetailScreen, "Proposal", false)}
              {(canCreateProposal || canUpdateProposal)
                ? stack("CreateEditProposal", CreateEditProposalScreen, "Proposal", false)
                : null}
              {canSendProposal
                ? stack("SendProposal", SendProposalScreen, "Send proposal", false)
                : null}
            </>
          ) : null}
          {canViewProducts ? (
            <>
              {stack("ProductsList", ProductsListScreen, "Products", false)}
              {stack("ProductDetail", ProductDetailScreen, "Product", false)}
            </>
          ) : null}
          {canViewQuotations ? (
            <>
              {stack("QuotationsList", QuotationsListScreen, "Quotations", false)}
              {stack("QuotationDetail", QuotationDetailScreen, "Quotation", false)}
              {canCreateQuotation
                ? stack("CreateQuotation", CreateQuotationScreen, "New quotation", false)
                : null}
            </>
          ) : null}
          {canViewSalesOrders ? (
            <>
              {stack("SalesOrdersList", SalesOrdersListScreen, "Sales orders", false)}
              {stack("SalesOrderDetail", SalesOrderDetailScreen, "Sales order", false)}
            </>
          ) : null}
          {canViewClients ? (
            <>
              {stack("ClientsList", ClientsListScreen, "Clients", false)}
              {stack("ClientDetail", ClientDetailScreen, "Client", false)}
              {canCreateClients
                ? stack("CreateClient", CreateClientScreen, "New client", true)
                : null}
            </>
          ) : null}
          {canViewClientFeedbackDashboard
            ? stack("ClientFeedbackDashboard", ClientFeedbackDashboardScreen, "Client Feedback", false)
            : null}
          {canViewMarketing ? (
            <>
              {stack("MarketingPortfolios", MarketingPortfoliosScreen, "Marketing", false)}
              {stack("PortfolioDetail", PortfolioDetailScreen, "Portfolio", false)}
            </>
          ) : null}
          {canViewApplications
            ? stack("ApplicationsList", ApplicationsListScreen, "Applications", false)
            : null}
          {canViewApplications
            ? stack("ApplicationDetails", ApplicationDetailsScreen, "Application", true)
            : null}
          {canViewJobs ? (
            <>
              {stack("JobsList", JobsListScreen, "Jobs", false)}
              {stack("JobDetail", JobDetailScreen, "Job", true)}
            </>
          ) : null}
          {canViewCandidates ? (
            <>
              {stack("CandidatesList", CandidatesListScreen, "Candidates", false)}
              {stack("CandidateDetail", CandidateDetailScreen, "Candidate", false)}
            </>
          ) : null}
          {canViewRecruitmentDashboard
            ? stack("RecruitmentDashboard", RecruitmentDashboardScreen, "Recruitment", false)
            : null}
          {canViewInterviews ? (
            <>
              {stack("InterviewsList", InterviewsListScreen, "Interviews", false)}
              {stack("InterviewDetail", InterviewDetailScreen, "Interview", false)}
            </>
          ) : null}
          {canCreateInterview
            ? stack("ScheduleInterview", ScheduleInterviewScreen, "Schedule Interview", false)
            : null}
          {canViewLeaveManagement
            ? stack("LeaveManagement", LeaveManagementScreen, "Leave Management", false)
            : null}
          {canViewEmployees ? (
            <>
              {stack("EmployeesList", EmployeesListScreen, "Employees", false)}
              {stack("EmployeeDetail", EmployeeDetailScreen, "Employee", false)}
            </>
          ) : null}
          {canViewDesignationTree
            ? stack("DesignationHierarchy", DesignationHierarchyScreen, "Designation", false)
            : null}
          {canViewOnboardingTeam ? (
            <>
              {stack("InternOnboardingTeam", InternOnboardingTeamScreen, "Onboarding", false)}
              {stack("InternOnboardingDetail", InternOnboardingDetailScreen, "Intern program", false)}
            </>
          ) : null}
          {canViewLeaveReports
            ? stack("LeaveReports", LeaveReportsScreen, "Leave Reports", false)
            : null}
          {canViewAnalytics
            ? stack("AnalyticsSummary", AnalyticsSummaryScreen, "Analytics", false)
            : null}
          {canViewUserActivity
            ? stack("UserActivitySummary", UserActivitySummaryScreen, "User Activity", false)
            : null}
          {canViewAttendance
            ? stack("AttendanceScreen", AttendanceScreen, "Attendance", false)
            : null}
          {canViewDailyTodo
            ? stack("DailyTodoScreen", DailyTodoScreen, "Daily Todo", false)
            : null}
          {canViewMyLeaves
            ? stack("MyLeavesScreen", MyLeavesScreen, "My Leaves", false)
            : null}
          {canViewMyPayslips
            ? stack("MyPayslipsScreen", MyPayslipsScreen, "My Payslips", false)
            : null}
          {canUseChat ? (
            <>
              {stack("ChatList", ChatListScreen, "Chat", false)}
              {stack("ChatChannel", ChatChannelScreen, "Chat", false)}
              {stack("ChatThread", ChatThreadScreen, "Thread", false)}
              {stack("ChatNew", ChatNewScreen, "New message", false)}
            </>
          ) : null}
          {canViewTasks ? (
            <>
              {stack("TasksList", TasksListScreen, "Tasks", false)}
              {stack("TaskDetail", TaskDetailScreen, "Task", false)}
            </>
          ) : null}
          {canViewPolicies
            ? stack("PoliciesScreen", PoliciesScreen, "Policies", false)
            : null}
          {canViewTimesheets
            ? stack("TimesheetsScreen", TimesheetsScreen, "Timesheets", false)
            : null}
          {canViewMyReviews
            ? stack("MyReviewsScreen", MyReviewsScreen, "My Reviews", false)
            : null}
          {canViewTeamReviews
            ? stack("TeamReviewsScreen", TeamReviewsScreen, "Team Reviews", false)
            : null}
          {canViewMyReviews || canViewTeamReviews
            ? stack("ReviewDetail", ReviewDetailScreen, "Review", false)
            : null}
          {canViewMyPoints
            ? stack("MyPointsScreen", MyPointsScreen, "My Points", false)
            : null}
          {canViewOnboardingMine
            ? stack("MyInternOnboarding", MyInternOnboardingScreen, "My Program", false)
            : null}
        </>
      )}
    </RootStack.Navigator>
  );
};

const styles = {
  mainTabs: {
    flex: 1
  },
  bootCenter: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const
  }
};
