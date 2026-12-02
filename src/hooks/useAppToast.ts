import { useCallback } from "react";
import Toast from "react-native-toast-message";
import { getApiErrorMessage } from "@api/client";
import {
  BOOKING_BLOCK_TOAST_MS,
  isBookingBlockMessage,
  isLongBookingErrorMessage,
  sanitizeBookingBlockMessage
} from "@utils/bookingBlockToast";

type ToastOptions = {
  visibilityTime?: number;
};

export function useAppToast() {
  const success = useCallback((message: string) => {
    Toast.show({ type: "success", text1: message, position: "bottom", visibilityTime: 3500 });
  }, []);

  const error = useCallback((message: string, options?: ToastOptions) => {
    const isBlock = isBookingBlockMessage(message);
    const long = isLongBookingErrorMessage(message);
    const text = isBlock ? sanitizeBookingBlockMessage(message) : message;
    Toast.show({
      type: "error",
      text1: text,
      position: "bottom",
      visibilityTime: options?.visibilityTime ?? (long ? BOOKING_BLOCK_TOAST_MS : 4000),
      text1NumberOfLines: long ? 8 : 3
    });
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
