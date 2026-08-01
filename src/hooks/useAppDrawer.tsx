import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

interface AppDrawerContextValue {
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
}

const AppDrawerContext = createContext<AppDrawerContextValue | null>(null);

export const AppDrawerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);

  const openDrawer = useCallback(() => setIsOpen(true), []);
  const closeDrawer = useCallback(() => setIsOpen(false), []);
  const toggleDrawer = useCallback(() => setIsOpen(prev => !prev), []);

  const value = useMemo(
    () => ({ isOpen, openDrawer, closeDrawer, toggleDrawer }),
    [isOpen, openDrawer, closeDrawer, toggleDrawer]
  );

  return <AppDrawerContext.Provider value={value}>{children}</AppDrawerContext.Provider>;
};

export function useAppDrawer(): AppDrawerContextValue {
  const ctx = useContext(AppDrawerContext);
  if (ctx == null) {
    throw new Error("useAppDrawer must be used within AppDrawerProvider");
  }
  return ctx;
}
