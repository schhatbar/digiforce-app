import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ActivityIndicator, Modal, StyleSheet, View } from "react-native";
import { theme } from "@theme/theme";

interface LoadingOverlayContextValue {
  show: () => void;
  hide: () => void;
  visible: boolean;
}

const LoadingOverlayContext = createContext<LoadingOverlayContextValue | null>(null);

export const LoadingOverlayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [visible, setVisible] = useState(false);
  const show = useCallback(() => setVisible(true), []);
  const hide = useCallback(() => setVisible(false), []);
  const value = useMemo(() => ({ show, hide, visible }), [show, hide, visible]);

  return (
    <LoadingOverlayContext.Provider value={value}>
      {children}
      <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.backdrop}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </Modal>
    </LoadingOverlayContext.Provider>
  );
};

export function useLoadingOverlay() {
  const ctx = useContext(LoadingOverlayContext);
  if (!ctx) {
    throw new Error("useLoadingOverlay must be used within LoadingOverlayProvider");
  }
  return ctx;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center"
  }
});
