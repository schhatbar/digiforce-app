import React, { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@hooks/useAppTheme";

interface Props {
  placeholder: string;
  disabled?: boolean;
  onSend: (text: string) => void;
}

/** The message box at the bottom of a channel or thread. */
export const ChatComposer: React.FC<Props> = ({ placeholder, disabled, onSend }) => {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const [text, setText] = useState("");
  const canSend = !disabled && text.trim().length > 0;
  const send = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  };
  return (
    <View style={[styles.wrap, { borderTopColor: c.border, backgroundColor: c.surface }]}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={c.textSecondary}
        multiline
        editable={!disabled}
        maxLength={8000}
        style={[styles.input, { color: c.text, backgroundColor: c.background, borderColor: c.border }]}
        accessibilityLabel={placeholder}
      />
      <Pressable
        onPress={send}
        disabled={!canSend}
        style={[styles.send, { backgroundColor: canSend ? c.primary : c.chipInactiveBg }]}
        accessibilityRole="button"
        accessibilityLabel="Send"
      >
        <Ionicons name="send" size={18} color={canSend ? "#fff" : c.textSecondary} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: 10, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, minHeight: 42, maxHeight: 140, borderWidth: 1, borderRadius: 21, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, fontSize: 15 },
  send: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" }
});
