import "react-native-gesture-handler";
import React from "react";
import { StatusBar } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";

import { AppNavigator } from "@navigation/AppNavigator";
import { navigationRef } from "@navigation/navigationRef";
import { AppToastHost } from "@components/ui/AppToast";
import { PushNotificationRegistrar } from "@components/PushNotificationRegistrar";
import { LeadOfferAcceptOverlay } from "@components/sales/LeadOfferAcceptOverlay";
import { LoadingOverlayProvider } from "@components/ui/LoadingOverlay";
import { AuthProvider } from "@hooks/useAuth";
import { AppThemeProvider, useAppTheme } from "@hooks/useAppTheme";

const queryClient = new QueryClient();

function ThemedAppShell() {
  const { theme, presetId } = useAppTheme();

  return (
    <LoadingOverlayProvider>
      <NavigationContainer
        key={presetId}
        ref={navigationRef}
        theme={theme.navigationTheme}
      >
        <StatusBar barStyle="dark-content" backgroundColor={theme.colors.surface} />
        <PushNotificationRegistrar />
        <AppNavigator />
        <LeadOfferAcceptOverlay />
      </NavigationContainer>
      <AppToastHost />
    </LoadingOverlayProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AppThemeProvider>
            <ThemedAppShell />
          </AppThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
