import { useCallback, useEffect, useRef, useState } from "react";
import {
  Keyboard,
  type KeyboardEvent,
  Platform,
  type ScrollView,
  type View
} from "react-native";
import { theme } from "@theme/theme";

const KEYBOARD_FIELD_GAP = theme.spacing(3);
const MULTILINE_EXTRA_SCROLL = theme.spacing(12);

type FieldFocusOptions = { multiline?: boolean };

export function useKeyboardAwareScroll() {
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const keyboardTopYRef = useRef(0);
  const pendingFieldRef = useRef<View | null>(null);
  const pendingFieldOptionsRef = useRef<FieldFocusOptions | undefined>(undefined);
  const [keyboardInset, setKeyboardInset] = useState(0);

  const scrollFieldIntoView = useCallback(
    (fieldRef: View | null, keyboardTopY: number, options?: FieldFocusOptions) => {
      if (fieldRef == null) {
        return;
      }

      const measureAndScroll = () => {
        fieldRef.measureInWindow((_x, fieldY, _w, fieldH) => {
          const gap = options?.multiline ? theme.spacing(6) : KEYBOARD_FIELD_GAP;
          const fieldBottom = fieldY + fieldH;
          const visibleBottom = keyboardTopY - gap;
          let overlap = fieldBottom - visibleBottom;

          if (options?.multiline) {
            overlap += MULTILINE_EXTRA_SCROLL;
          }

          if (overlap <= 0) {
            return;
          }

          scrollRef.current?.scrollTo({
            y: scrollYRef.current + overlap,
            animated: true
          });
        });
      };

      const delay = Platform.OS === "android" ? (options?.multiline ? 120 : 50) : 0;

      if (delay > 0) {
        setTimeout(measureAndScroll, delay);
        return;
      }

      requestAnimationFrame(measureAndScroll);
    },
    []
  );

  const onFieldFocus = useCallback(
    (fieldRef: View | null, options?: FieldFocusOptions) => {
      if (fieldRef == null) {
        return;
      }

      pendingFieldRef.current = fieldRef;
      pendingFieldOptionsRef.current = options;

      if (keyboardTopYRef.current > 0) {
        scrollFieldIntoView(fieldRef, keyboardTopYRef.current, options);
        pendingFieldRef.current = null;
        pendingFieldOptionsRef.current = undefined;
      }
    },
    [scrollFieldIntoView]
  );

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const onKeyboardShow = (event: KeyboardEvent) => {
      keyboardTopYRef.current = event.endCoordinates.screenY;
      setKeyboardInset(event.endCoordinates.height);

      if (pendingFieldRef.current != null) {
        scrollFieldIntoView(
          pendingFieldRef.current,
          event.endCoordinates.screenY,
          pendingFieldOptionsRef.current
        );
        pendingFieldRef.current = null;
        pendingFieldOptionsRef.current = undefined;
      }
    };

    const onKeyboardHide = () => {
      keyboardTopYRef.current = 0;
      setKeyboardInset(0);
      pendingFieldRef.current = null;
      pendingFieldOptionsRef.current = undefined;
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
    keyboardInset,
    scrollProps: {
      keyboardShouldPersistTaps: "handled" as const,
      scrollEventThrottle: 16,
      onScroll
    }
  };
}
