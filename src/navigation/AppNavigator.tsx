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
import { LeaveManagementScreen } from "@screens/hr/LeaveManagementScreen";
import { EmployeesListScreen } from "@screens/hr/EmployeesListScreen";
import { EmployeeDetailScreen } from "@screens/hr/EmployeeDetailScreen";
import { DesignationHierarchyScreen } from "@screens/hr/DesignationHierarchyScreen";
import { InternOnboardingTeamScreen } from "@screens/hr/InternOnboardingTeamScreen";
import {
  AnalyticsSummaryScreen,
  LeaveReportsScreen,
  UserActivitySummaryScreen
} from "@screens/hr/HrReportsScreens";
import { WorkHubScreen } from "@screens/work/WorkHubScreen";
import { AttendanceScreen } from "@screens/work/AttendanceScreen";
import { DailyTodoScreen } from "@screens/work/DailyTodoScreen";
import { MyLeavesScreen } from "@screens/work/MyLeavesScreen";
import { TasksListScreen } from "@screens/work/TasksListScreen";
import { TimesheetsScreen } from "@screens/work/TimesheetsScreen";
import { MyReviewsScreen } from "@screens/work/MyReviewsScreen";
import { TeamReviewsScreen } from "@screens/work/TeamReviewsScreen";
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
  headerShown = true
) {
  return (
    <RootStack.Screen
      key={name}
      name={name}
      component={component}
      options={{ headerShown, title, headerBackTitle: "Back" }}
    />
  );
}

export const AppNavigator: React.FC = () => {
  const { user, initialized } = useAuth();
  const {
    canViewPortalOverview,
    canViewLeads,
    canManageLeads,
    canViewClients,
    canCreateClients,
    canViewMarketing,
    canViewClientFeedbackDashboard,
    canViewApplications,
    canViewJobs,
    canViewCandidates,
    canViewRecruitmentDashboard,
    canViewInterviews,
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
    canViewTasks,
    canViewTimesheets,
    canViewMyReviews,
    canViewTeamReviews,
    canViewMyPoints,
    canViewOnboardingMine
  } = usePermissions();

  if (!initialized) {
    return (
      <ScreenLayout>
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
            ? stackScreen("PortalOverview", DashboardScreen, "Portal overview")
            : null}
          {canViewLeads ? (
            <>
              {stackScreen("SalesLeadsList", SalesLeadsListScreen, "Sales Leads", false)}
              {stackScreen("LeadDetail", LeadDetailScreen, "Lead details")}
              {canManageLeads ? stackScreen("CreateLead", CreateLeadScreen, "New lead") : null}
            </>
          ) : null}
          {canViewClients ? (
            <>
              {stackScreen("ClientsList", ClientsListScreen, "Clients", false)}
              {stackScreen("ClientDetail", ClientDetailScreen, "Client")}
              {canCreateClients ? stackScreen("CreateClient", CreateClientScreen, "New client") : null}
            </>
          ) : null}
          {canViewClientFeedbackDashboard
            ? stackScreen(
                "ClientFeedbackDashboard",
                ClientFeedbackDashboardScreen,
                "Client Feedback",
                false
              )
            : null}
          {canViewMarketing ? (
            <>
              {stackScreen("MarketingPortfolios", MarketingPortfoliosScreen, "Marketing", false)}
              {stackScreen("PortfolioDetail", PortfolioDetailScreen, "Portfolio")}
            </>
          ) : null}
          {canViewApplications
            ? stackScreen("ApplicationsList", ApplicationsListScreen, "Applications", false)
            : null}
          {canViewApplications
            ? stackScreen("ApplicationDetails", ApplicationDetailsScreen, "Application")
            : null}
          {canViewJobs ? (
            <>
              {stackScreen("JobsList", JobsListScreen, "Jobs", false)}
              {stackScreen("JobDetail", JobDetailScreen, "Job")}
            </>
          ) : null}
          {canViewCandidates ? (
            <>
              {stackScreen("CandidatesList", CandidatesListScreen, "Candidates", false)}
              {stackScreen("CandidateDetail", CandidateDetailScreen, "Candidate")}
            </>
          ) : null}
          {canViewRecruitmentDashboard
            ? stackScreen("RecruitmentDashboard", RecruitmentDashboardScreen, "Recruitment", false)
            : null}
          {canViewInterviews ? (
            <>
              {stackScreen("InterviewsList", InterviewsListScreen, "Interviews", false)}
              {stackScreen("InterviewDetail", InterviewDetailScreen, "Interview")}
            </>
          ) : null}
          {canViewLeaveManagement
            ? stackScreen("LeaveManagement", LeaveManagementScreen, "Leave Management", false)
            : null}
          {canViewEmployees ? (
            <>
              {stackScreen("EmployeesList", EmployeesListScreen, "Employees", false)}
              {stackScreen("EmployeeDetail", EmployeeDetailScreen, "Employee")}
            </>
          ) : null}
          {canViewDesignationTree
            ? stackScreen("DesignationHierarchy", DesignationHierarchyScreen, "Designation", false)
            : null}
          {canViewOnboardingTeam
            ? stackScreen("InternOnboardingTeam", InternOnboardingTeamScreen, "Onboarding", false)
            : null}
          {canViewLeaveReports
            ? stackScreen("LeaveReports", LeaveReportsScreen, "Leave Reports", false)
            : null}
          {canViewAnalytics
            ? stackScreen("AnalyticsSummary", AnalyticsSummaryScreen, "Analytics", false)
            : null}
          {canViewUserActivity
            ? stackScreen("UserActivitySummary", UserActivitySummaryScreen, "User Activity", false)
            : null}
          {canViewAttendance
            ? stackScreen("AttendanceScreen", AttendanceScreen, "Attendance", false)
            : null}
          {canViewDailyTodo
            ? stackScreen("DailyTodoScreen", DailyTodoScreen, "Daily Todo", false)
            : null}
          {canViewMyLeaves
            ? stackScreen("MyLeavesScreen", MyLeavesScreen, "My Leaves", false)
            : null}
          {canViewTasks ? stackScreen("TasksList", TasksListScreen, "Tasks", false) : null}
          {canViewTimesheets
            ? stackScreen("TimesheetsScreen", TimesheetsScreen, "Timesheets", false)
            : null}
          {canViewMyReviews
            ? stackScreen("MyReviewsScreen", MyReviewsScreen, "My Reviews", false)
            : null}
          {canViewTeamReviews
            ? stackScreen("TeamReviewsScreen", TeamReviewsScreen, "Team Reviews", false)
            : null}
          {canViewMyPoints ? stackScreen("MyPointsScreen", MyPointsScreen, "My Points", false) : null}
          {canViewOnboardingMine
            ? stackScreen("MyInternOnboarding", MyInternOnboardingScreen, "My Program", false)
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
