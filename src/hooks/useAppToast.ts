import { useCallback } from "react";
import Toast from "react-native-toast-message";
import { getApiErrorMessage } from "@api/client";

export function useAppToast() {
  const success = useCallback((message: string) => {
    Toast.show({ type: "success", text1: message, position: "bottom", visibilityTime: 3500 });
  }, []);

  const error = useCallback((message: string) => {
    Toast.show({ type: "error", text1: message, position: "bottom", visibilityTime: 4000 });
  }, []);

  const info = useCallback((message: string) => {
    Toast.show({ type: "info", text1: message, position: "bottom", visibilityTime: 3500 });
  }, []);

  const errorFrom = useCallback(
    (err: unknown, fallback: string) => {
      error(getApiErrorMessage(err, fallback));
    },
    [error]
  );

  return { success, error, info, errorFrom };
}
