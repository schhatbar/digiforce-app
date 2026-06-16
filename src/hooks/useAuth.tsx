import React, { useCallback, useContext, useEffect, useState } from "react";

import {

  login as loginApi,

  getCurrentUser,

  logout as logoutApi

} from "@api/authApi";

import { getApiErrorMessage, getStoredToken } from "@api/client";

import { INVALID_CREDENTIALS_MESSAGE } from "@config/appConfig";

import type { User } from "@types/domain";



interface AuthContextValue {

  user: User | null;

  loading: boolean;

  initialized: boolean;

  loginError: string | null;

  login: (email: string, password: string) => Promise<void>;

  logout: () => Promise<void>;

  clearLoginError: () => void;

}



const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);



export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({

  children

}) => {

  const [user, setUser] = useState<User | null>(null);

  const [loading, setLoading] = useState(false);

  const [initialized, setInitialized] = useState(false);

  const [loginError, setLoginError] = useState<string | null>(null);



  const bootstrap = useCallback(async () => {

    try {

      const token = await getStoredToken();

      if (!token) {

        setInitialized(true);

        return;

      }

      const currentUser = await getCurrentUser();

      setUser(currentUser);

    } catch {

      await logoutApi();

    } finally {

      setInitialized(true);

    }

  }, []);



  useEffect(() => {

    void bootstrap();

  }, [bootstrap]);



  const clearLoginError = useCallback(() => {

    setLoginError(null);

  }, []);



  const login = useCallback(async (email: string, password: string) => {

    setLoading(true);

    setLoginError(null);

    try {

      const response = await loginApi({ email, password });

      setUser(response.user);

    } catch (error) {

      const message = getApiErrorMessage(error, INVALID_CREDENTIALS_MESSAGE);

      setLoginError(message);

      throw error;

    } finally {

      setLoading(false);

    }

  }, []);



  const logout = useCallback(async () => {

    setLoading(true);

    try {

      await logoutApi();

      setUser(null);

      setLoginError(null);

    } finally {

      setLoading(false);

    }

  }, []);



  return (

    <AuthContext.Provider

      value={{

        user,

        loading,

        initialized,

        loginError,

        login,

        logout,

        clearLoginError

      }}

    >

      {children}

    </AuthContext.Provider>

  );

};



export function useAuth(): AuthContextValue {

  const ctx = useContext(AuthContext);

  if (!ctx) {

    throw new Error("useAuth must be used within AuthProvider");

  }

  return ctx;

}


