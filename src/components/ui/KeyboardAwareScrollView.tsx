import React, { createContext, useContext } from "react";
import { ScrollView, type ScrollViewProps } from "react-native";
import { useKeyboardAwareScroll } from "@hooks/useKeyboardAwareScroll";

type KeyboardAwareScrollContextValue = {
  onFieldFocus: (fieldRef: import("react-native").View | null) => void;
};

const KeyboardAwareScrollContext = createContext<KeyboardAwareScrollContextValue | null>(
  null
);

export function useKeyboardAwareScrollContext(): KeyboardAwareScrollContextValue | null {
  return useContext(KeyboardAwareScrollContext);
}

interface KeyboardAwareScrollViewProps extends ScrollViewProps {
  children: React.ReactNode;
}

export const KeyboardAwareScrollView: React.FC<KeyboardAwareScrollViewProps> = ({
  children,
  ...scrollProps
}) => {
  const { scrollRef, onFieldFocus, scrollProps: keyboardScrollProps } =
    useKeyboardAwareScroll();

  return (
    <KeyboardAwareScrollContext.Provider value={{ onFieldFocus }}>
      <ScrollView ref={scrollRef} {...keyboardScrollProps} {...scrollProps}>
        {children}
      </ScrollView>
    </KeyboardAwareScrollContext.Provider>
  );
};
