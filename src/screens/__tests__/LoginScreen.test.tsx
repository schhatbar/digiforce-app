import React from "react";
import { render, screen } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LoginScreen } from "../LoginScreen";
import { APP_TAGLINE } from "@config/appConfig";

function wrap(children: React.ReactElement) {
  const queryClient = new QueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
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

describe("LoginScreen", () => {
  it("renders DigiForce sign in screen", () => {
    render(wrap(<LoginScreen />));
    expect(screen.getByText(APP_TAGLINE)).toBeTruthy();
    expect(screen.getByText("Email")).toBeTruthy();
    expect(screen.getByText("Sign in")).toBeTruthy();
  });
});
