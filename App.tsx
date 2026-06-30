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
import { LoadingOverlayProvider } from "@components/ui/LoadingOverlay";
import { AuthProvider } from "@hooks/useAuth";
import { theme } from "@theme/theme";

const queryClient = new QueryClient();

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <LoadingOverlayProvider>
            <NavigationContainer ref={navigationRef} theme={theme.navigationTheme}>
              <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
              <PushNotificationRegistrar />
              <AppNavigator />
            </NavigationContainer>
            <AppToastHost />
          </LoadingOverlayProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

