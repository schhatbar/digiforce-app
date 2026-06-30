import React, { useMemo } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { ActivityIndicator, Platform, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@hooks/useAuth";
import { usePermissions } from "@hooks/usePermissions";
import { useMobileMenu } from "@hooks/useMobileMenu";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoginScreen } from "@screens/LoginScreen";
import { HomeScreen } from "@screens/HomeScreen";
import { DashboardScreen } from "@screens/DashboardScreen";
import { ApplicationDetailsScreen } from "@screens/ApplicationDetailsScreen";
import { ApplicationsListScreen } from "@screens/ApplicationsListScreen";
import { ProfileScreen } from "@screens/ProfileScreen";
import { SalesLeadsListScreen } from "@screens/SalesLeadsListScreen";
import { LeadDetailScreen } from "@screens/LeadDetailScreen";
import { CreateLeadScreen } from "@screens/CreateLeadScreen";
import { SalesHubScreen } from "@screens/sales/SalesHubScreen";
import { ClientsListScreen } from "@screens/sales/ClientsListScreen";
import { ClientDetailScreen } from "@screens/sales/ClientDetailScreen";
import { CreateClientScreen } from "@screens/sales/CreateClientScreen";
import { ClientFeedbackDashboardScreen } from "@screens/sales/ClientFeedbackDashboardScreen";
import { ProposalsListScreen } from "@screens/sales/ProposalsListScreen";
import { ProposalDetailScreen } from "@screens/sales/ProposalDetailScreen";
import { CreateEditProposalScreen } from "@screens/sales/CreateEditProposalScreen";
import { SendProposalScreen } from "@screens/sales/SendProposalScreen";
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
import { TimesheetsScreen } from "@screens/work/TimesheetsScreen";
import { MyReviewsScreen } from "@screens/work/MyReviewsScreen";
import { TeamReviewsScreen } from "@screens/work/TeamReviewsScreen";
import { ReviewDetailScreen } from "@screens/work/ReviewDetailScreen";
import { TaskDetailScreen } from "@screens/work/TaskDetailScreen";
import { MyPointsScreen } from "@screens/work/MyPointsScreen";
import { MyInternOnboardingScreen } from "@screens/work/MyInternOnboardingScreen";
import { getDefaultHomeTab } from "@utils/defaultHomeTab";
import type { MainTabParamList, RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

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
  const { insets, tabBarHeight } = useLayoutInsets();

  const initialRouteName = useMemo(
    () => getDefaultHomeTab(hasAnyMenuAccess, { canViewSalesHub, canViewHrHub, canViewWorkHub }),
    [hasAnyMenuAccess, canViewSalesHub, canViewHrHub, canViewWorkHub]
  );

  return (
    <View style={styles.mainTabs}>
      <Tab.Navigator
        initialRouteName={initialRouteName}
        screenOptions={{
          headerShown: true,
          headerStatusBarHeight: insets.top,
          headerStyle: {
            backgroundColor: theme.colors.surface,
            elevation: 0,
            shadowOpacity: 0,
            borderBottomWidth: 1,
            borderBottomColor: theme.colors.border
          },
          headerTitleStyle: {
            fontWeight: "700",
            fontSize: 18,
            color: theme.colors.text
          },
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.textSecondary,
          tabBarStyle: {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
            borderTopWidth: 1,
            height: tabBarHeight,
            paddingBottom: Math.max(insets.bottom, Platform.OS === "ios" ? 10 : 8),
            paddingTop: 8
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "600"
          },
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
    </View>
  );
};

function stackScreen(
  name: keyof RootStackParamList,
  component: React.ComponentType,
  title: string,
  headerShown = true,
  statusBarHeight: number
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
        headerStatusBarHeight: statusBarHeight,
        headerStyle: {
          backgroundColor: theme.colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.border
        },
        headerTintColor: theme.colors.primary,
        headerTitleStyle: { fontWeight: "700", fontSize: 17, color: theme.colors.text }
      }}
    />
  );
}

export const AppNavigator: React.FC = () => {
  const { user, initialized } = useAuth();
  const { insets } = useLayoutInsets();
  const {
    canViewPortalOverview,
    canViewLeads,
    canManageLeads,
    canViewProposals,
    canCreateProposal,
    canUpdateProposal,
    canSendProposal,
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
    canViewTimesheets,
    canViewMyReviews,
    canViewTeamReviews,
    canViewMyPoints,
    canViewOnboardingMine
  } = usePermissions();

  if (!initialized) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <View style={styles.bootCenter}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      </ScreenLayout>
    );
  }

  const isAuthenticated = Boolean(user);

  return (
    <RootStack.Navigator
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.primary,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: theme.colors.background }
      }}
    >
      {!isAuthenticated ? (
        <RootStack.Screen name="Auth" component={LoginScreen} />
      ) : (
        <>
          <RootStack.Screen name="Main" component={MainTabs} />
          {canViewPortalOverview
            ? stackScreen("PortalOverview", DashboardScreen, "Portal overview", false, insets.top)
            : null}
          {canViewLeads ? (
            <>
              {stackScreen("SalesLeadsList", SalesLeadsListScreen, "Sales Leads", false, insets.top)}
              {stackScreen("LeadDetail", LeadDetailScreen, "Lead details", true, insets.top)}
              {canManageLeads
                ? stackScreen("CreateLead", CreateLeadScreen, "New lead", true, insets.top)
                : null}
            </>
          ) : null}
          {canViewProposals ? (
            <>
              {stackScreen("ProposalsList", ProposalsListScreen, "Proposals", false, insets.top)}
              {stackScreen("ProposalDetail", ProposalDetailScreen, "Proposal", false, insets.top)}
              {(canCreateProposal || canUpdateProposal)
                ? stackScreen("CreateEditProposal", CreateEditProposalScreen, "Proposal", false, insets.top)
                : null}
              {canSendProposal
                ? stackScreen("SendProposal", SendProposalScreen, "Send proposal", false, insets.top)
                : null}
            </>
          ) : null}
          {canViewClients ? (
            <>
              {stackScreen("ClientsList", ClientsListScreen, "Clients", false, insets.top)}
              {stackScreen("ClientDetail", ClientDetailScreen, "Client", false, insets.top)}
              {canCreateClients
                ? stackScreen("CreateClient", CreateClientScreen, "New client", true, insets.top)
                : null}
            </>
          ) : null}
          {canViewClientFeedbackDashboard
            ? stackScreen(
                "ClientFeedbackDashboard",
                ClientFeedbackDashboardScreen,
                "Client Feedback",
                false,
                insets.top
              )
            : null}
          {canViewMarketing ? (
            <>
              {stackScreen(
                "MarketingPortfolios",
                MarketingPortfoliosScreen,
                "Marketing",
                false,
                insets.top
              )}
              {stackScreen("PortfolioDetail", PortfolioDetailScreen, "Portfolio", false, insets.top)}
            </>
          ) : null}
          {canViewApplications
            ? stackScreen(
                "ApplicationsList",
                ApplicationsListScreen,
                "Applications",
                false,
                insets.top
              )
            : null}
          {canViewApplications
            ? stackScreen(
                "ApplicationDetails",
                ApplicationDetailsScreen,
                "Application",
                true,
                insets.top
              )
            : null}
          {canViewJobs ? (
            <>
              {stackScreen("JobsList", JobsListScreen, "Jobs", false, insets.top)}
              {stackScreen("JobDetail", JobDetailScreen, "Job", true, insets.top)}
            </>
          ) : null}
          {canViewCandidates ? (
            <>
              {stackScreen("CandidatesList", CandidatesListScreen, "Candidates", false, insets.top)}
              {stackScreen("CandidateDetail", CandidateDetailScreen, "Candidate", false, insets.top)}
            </>
          ) : null}
          {canViewRecruitmentDashboard
            ? stackScreen(
                "RecruitmentDashboard",
                RecruitmentDashboardScreen,
                "Recruitment",
                false,
                insets.top
              )
            : null}
          {canViewInterviews ? (
            <>
              {stackScreen("InterviewsList", InterviewsListScreen, "Interviews", false, insets.top)}
              {stackScreen("InterviewDetail", InterviewDetailScreen, "Interview", false, insets.top)}
            </>
          ) : null}
          {canCreateInterview
            ? stackScreen(
                "ScheduleInterview",
                ScheduleInterviewScreen,
                "Schedule Interview",
                false,
                insets.top
              )
            : null}
          {canViewLeaveManagement
            ? stackScreen(
                "LeaveManagement",
                LeaveManagementScreen,
                "Leave Management",
                false,
                insets.top
              )
            : null}
          {canViewEmployees ? (
            <>
              {stackScreen("EmployeesList", EmployeesListScreen, "Employees", false, insets.top)}
              {stackScreen("EmployeeDetail", EmployeeDetailScreen, "Employee", false, insets.top)}
            </>
          ) : null}
          {canViewDesignationTree
            ? stackScreen(
                "DesignationHierarchy",
                DesignationHierarchyScreen,
                "Designation",
                false,
                insets.top
              )
            : null}
          {canViewOnboardingTeam ? (
            <>
              {stackScreen(
                "InternOnboardingTeam",
                InternOnboardingTeamScreen,
                "Onboarding",
                false,
                insets.top
              )}
              {stackScreen(
                "InternOnboardingDetail",
                InternOnboardingDetailScreen,
                "Intern program",
                false,
                insets.top
              )}
            </>
          ) : null}
          {canViewLeaveReports
            ? stackScreen("LeaveReports", LeaveReportsScreen, "Leave Reports", false, insets.top)
            : null}
          {canViewAnalytics
            ? stackScreen("AnalyticsSummary", AnalyticsSummaryScreen, "Analytics", false, insets.top)
            : null}
          {canViewUserActivity
            ? stackScreen(
                "UserActivitySummary",
                UserActivitySummaryScreen,
                "User Activity",
                false,
                insets.top
              )
            : null}
          {canViewAttendance
            ? stackScreen("AttendanceScreen", AttendanceScreen, "Attendance", false, insets.top)
            : null}
          {canViewDailyTodo
            ? stackScreen("DailyTodoScreen", DailyTodoScreen, "Daily Todo", false, insets.top)
            : null}
          {canViewMyLeaves
            ? stackScreen("MyLeavesScreen", MyLeavesScreen, "My Leaves", false, insets.top)
            : null}
          {canViewMyPayslips
            ? stackScreen("MyPayslipsScreen", MyPayslipsScreen, "My Payslips", false, insets.top)
            : null}
          {canViewTasks ? (
            <>
              {stackScreen("TasksList", TasksListScreen, "Tasks", false, insets.top)}
              {stackScreen("TaskDetail", TaskDetailScreen, "Task", false, insets.top)}
            </>
          ) : null}
          {canViewTimesheets
            ? stackScreen("TimesheetsScreen", TimesheetsScreen, "Timesheets", false, insets.top)
            : null}
          {canViewMyReviews
            ? stackScreen("MyReviewsScreen", MyReviewsScreen, "My Reviews", false, insets.top)
            : null}
          {canViewTeamReviews
            ? stackScreen("TeamReviewsScreen", TeamReviewsScreen, "Team Reviews", false, insets.top)
            : null}
          {canViewMyReviews || canViewTeamReviews
            ? stackScreen("ReviewDetail", ReviewDetailScreen, "Review", false, insets.top)
            : null}
          {canViewMyPoints
            ? stackScreen("MyPointsScreen", MyPointsScreen, "My Points", false, insets.top)
            : null}
          {canViewOnboardingMine
            ? stackScreen("MyInternOnboarding", MyInternOnboardingScreen, "My Program", false, insets.top)
            : null}
        </>
      )}
    </RootStack.Navigator>
  );
};

const styles = {
  mainTabs: {
    flex: 1,
    backgroundColor: theme.colors.surface
  },
  bootCenter: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const
  }
};
