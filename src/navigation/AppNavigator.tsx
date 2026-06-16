import React, { useMemo } from "react";

import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { ActivityIndicator, Platform, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "@hooks/useAuth";

import { usePermissions } from "@hooks/usePermissions";

import { useMobileMenu } from "@hooks/useMobileMenu";

import { useLayoutInsets } from "@hooks/useLayoutInsets";

import { ScreenSafeArea } from "@components/ui/ScreenSafeArea";

import { LoginScreen } from "@screens/LoginScreen";

import { HomeScreen } from "@screens/HomeScreen";

import { DashboardScreen } from "@screens/DashboardScreen";

import { ApplicationDetailsScreen } from "@screens/ApplicationDetailsScreen";

import { ProfileScreen } from "@screens/ProfileScreen";

import { SalesLeadsListScreen } from "@screens/SalesLeadsListScreen";

import { LeadDetailScreen } from "@screens/LeadDetailScreen";

import { CreateLeadScreen } from "@screens/CreateLeadScreen";

import { getDefaultHomeTab } from "@utils/defaultHomeTab";

import { theme } from "@theme/theme";



export type RootStackParamList = {

  Auth: undefined;

  Main: undefined;

  PortalOverview: undefined;

  SalesLeadsList: undefined;

  ApplicationDetails: { applicationId: string };

  LeadDetail: { leadId: string };

  CreateLead: undefined;

};



export type MainTabParamList = {

  HomeTab: undefined;

  ProfileTab: undefined;

};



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

  const { insets, tabBarHeight } = useLayoutInsets();



  const initialRouteName = useMemo(

    () => getDefaultHomeTab(hasAnyMenuAccess),

    [hasAnyMenuAccess]

  );



  return (

    <ScreenSafeArea edges={["top", "left", "right"]} style={{ backgroundColor: theme.colors.surface }}>

      <Tab.Navigator

        initialRouteName={initialRouteName}

        screenOptions={{

          headerShown: true,

          headerStatusBarHeight: 0,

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

    </ScreenSafeArea>

  );

};



export const AppNavigator: React.FC = () => {

  const { user, initialized } = useAuth();

  const { canViewPortalOverview, canViewLeads, canManageLeads } = usePermissions();



  if (!initialized) {

    return (

      <ScreenSafeArea>

        <View style={styles.bootCenter}>

          <ActivityIndicator color={theme.colors.primary} size="large" />

        </View>

      </ScreenSafeArea>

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

          {canViewPortalOverview ? (

            <RootStack.Screen

              name="PortalOverview"

              component={DashboardScreen}

              options={{

                headerShown: true,

                title: "Portal overview",

                headerBackTitle: "Back"

              }}

            />

          ) : null}

          {canViewLeads ? (

            <>

              <RootStack.Screen

                name="SalesLeadsList"

                component={SalesLeadsListScreen}

                options={{

                  headerShown: false,

                  title: "Sales Leads",

                  headerBackTitle: "Back"

                }}

              />

              <RootStack.Screen

                name="LeadDetail"

                component={LeadDetailScreen}

                options={{

                  headerShown: true,

                  title: "Lead details",

                  headerBackTitle: "Back"

                }}

              />

              {canManageLeads ? (

                <RootStack.Screen

                  name="CreateLead"

                  component={CreateLeadScreen}

                  options={{

                    headerShown: true,

                    title: "New lead",

                    headerBackTitle: "Back"

                  }}

                />

              ) : null}

            </>

          ) : null}

          <RootStack.Screen

            name="ApplicationDetails"

            component={ApplicationDetailsScreen}

            options={{

              headerShown: true,

              title: "Application",

              headerBackTitle: "Back"

            }}

          />

        </>

      )}

    </RootStack.Navigator>

  );

};



const styles = {

  bootCenter: {

    flex: 1,

    alignItems: "center" as const,

    justifyContent: "center" as const

  }

};


