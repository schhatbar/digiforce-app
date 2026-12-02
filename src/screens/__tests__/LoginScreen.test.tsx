import React from "react";
import { render, screen } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LoginScreen } from "../LoginScreen";
import { APP_TAGLINE } from "@config/appConfig";
import { AppThemeProvider } from "@hooks/useAppTheme";

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, bottom: 0, right: 0 }
};

function wrap(children: React.ReactElement) {
  const queryClient = new QueryClient();
  return (
    <SafeAreaProvider initialMetrics={safeAreaMetrics}>
      <AppThemeProvider>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

jest.mock("@hooks/useAuth", () => ({
  useAuth: () => ({
    login: jest.fn(),
    loading: false,
    loginError: null,
    clearLoginError: jest.fn()
  })
}));

jest.mock("@react-navigation/native", () => {
  const actual = jest.requireActual("@react-navigation/native");
  return {
    ...actual,
    useNavigationState: (selector: (state: null) => unknown) => selector(null)
  };
});

describe("LoginScreen", () => {
  it("renders DigiForce sign in screen", () => {
    render(wrap(<LoginScreen />));
    expect(screen.getByText(APP_TAGLINE)).toBeTruthy();
    expect(screen.getByText("Email")).toBeTruthy();
    expect(screen.getByText("Sign in")).toBeTruthy();
  });
});
