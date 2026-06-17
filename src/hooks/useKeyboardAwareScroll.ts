import { useCallback, useEffect, useRef } from "react";
import {
  Keyboard,
  type KeyboardEvent,
  Platform,
  type ScrollView,
  type View
} from "react-native";
import { theme } from "@theme/theme";

const KEYBOARD_FIELD_GAP = theme.spacing(3);

export function useKeyboardAwareScroll() {
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const keyboardTopYRef = useRef(0);
  const pendingFieldRef = useRef<View | null>(null);

  const scrollFieldIntoView = useCallback((fieldRef: View | null, keyboardTopY: number) => {
    if (fieldRef == null) {
      return;
    }

    const measureAndScroll = () => {
      fieldRef.measureInWindow((_x, fieldY, _w, fieldH) => {
        const fieldBottom = fieldY + fieldH;
        const visibleBottom = keyboardTopY - KEYBOARD_FIELD_GAP;
        const overlap = fieldBottom - visibleBottom;

        if (overlap <= 0) {
          return;
        }

        scrollRef.current?.scrollTo({
          y: scrollYRef.current + overlap,
          animated: true
        });
      });
    };

    if (Platform.OS === "android") {
      setTimeout(measureAndScroll, 50);
      return;
    }

    requestAnimationFrame(measureAndScroll);
  }, []);

  const onFieldFocus = useCallback(
    (fieldRef: View | null) => {
      if (fieldRef == null) {
        return;
      }

      pendingFieldRef.current = fieldRef;

      if (keyboardTopYRef.current > 0) {
        scrollFieldIntoView(fieldRef, keyboardTopYRef.current);
        pendingFieldRef.current = null;
      }
    },
    [scrollFieldIntoView]
  );

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const onKeyboardShow = (event: KeyboardEvent) => {
      keyboardTopYRef.current = event.endCoordinates.screenY;

      if (pendingFieldRef.current != null) {
        scrollFieldIntoView(pendingFieldRef.current, event.endCoordinates.screenY);
        pendingFieldRef.current = null;
      }
    };

    const onKeyboardHide = () => {
      keyboardTopYRef.current = 0;
      pendingFieldRef.current = null;
    };

    const showSub = Keyboard.addListener(showEvent, onKeyboardShow);
    const hideSub = Keyboard.addListener(hideEvent, onKeyboardHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [scrollFieldIntoView]);

  const onScroll = useCallback((event: { nativeEvent: { contentOffset: { y: number } } }) => {
    scrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  return {
    scrollRef,
    onScroll,
    onFieldFocus,
    scrollProps: {
      keyboardShouldPersistTaps: "handled" as const,
      scrollEventThrottle: 16,
      onScroll
    }
  };
}
