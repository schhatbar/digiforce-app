import type { NavigatorScreenParams } from "@react-navigation/native";

export type MainTabParamList = {
  HomeTab: undefined;
  SalesTab: undefined;
  WorkTab: undefined;
  HrTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  PortalOverview: undefined;
  SalesLeadsList: { stage?: string; assignedUserId?: string } | undefined;
  LeadDetail: { leadId: string };
  CreateLead: undefined;
  ClientsList: undefined;
  ClientDetail: { clientId: string };
  CreateClient: undefined;
  ClientFeedbackDashboard: undefined;
  MarketingPortfolios: undefined;
  PortfolioDetail: { portfolioId: string; clientName?: string; platform?: string };
  ApplicationsList: { jobId?: string } | undefined;
  ApplicationDetails: { applicationId: string };
  JobsList: undefined;
  JobDetail: { jobId: string };
  CandidatesList: undefined;
  CandidateDetail: { candidateId: string };
  RecruitmentDashboard: undefined;
  InterviewsList: undefined;
  InterviewDetail: { interviewId: string };
  ScheduleInterview: { applicationId?: string } | undefined;
  ReviewDetail: { reviewId: string; team?: boolean };
  TaskDetail: { taskId: string };
  InternOnboardingDetail: { userId: string; name?: string };
  LeaveManagement: undefined;
  EmployeesList: undefined;
  EmployeeDetail: { employeeId: string };
  DesignationHierarchy: undefined;
  InternOnboardingTeam: undefined;
  LeaveReports: undefined;
  AnalyticsSummary: undefined;
  UserActivitySummary: undefined;
  AttendanceScreen: undefined;
  DailyTodoScreen: undefined;
  MyLeavesScreen: undefined;
  MyPayslipsScreen: undefined;
  TasksList: undefined;
  TimesheetsScreen: undefined;
  MyReviewsScreen: undefined;
  TeamReviewsScreen: undefined;
  MyPointsScreen: undefined;
  MyInternOnboarding: undefined;
  ProposalsList: undefined;
  ProposalDetail: { proposalId: string };
  CreateEditProposal: { proposalId?: string; leadId?: string } | undefined;
  SendProposal: {
    proposalId: string;
    leadId?: string;
    leadContactName?: string;
    leadEmail?: string;
    leadPhone?: string;
  };
};

export type MobileStackRoute = keyof RootStackParamList;
