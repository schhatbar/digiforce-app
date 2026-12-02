import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  type DateTimePickerEvent
} from "@react-native-community/datetimepicker";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { theme } from "@theme/theme";

type PickerMode = "date" | "time" | "datetime";
type PickerDisplay = "default" | "spinner" | "calendar" | "clock" | "inline";

interface AppDatePickerProps {
  label: string;
  value: Date | null;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  error?: string;
  /** Default `date` — opens calendar. Override only when explicitly required. */
  mode?: PickerMode;
  display?: PickerDisplay;
  disabled?: boolean;
  /** Use inside FormFieldStack — parent gap handles spacing. */
  stacked?: boolean;
  /** Show the date as a label (no picker chrome). */
  readOnly?: boolean;
}

function formatDateValue(date: Date | null, mode: PickerMode): string {
  if (date == null) {
    return mode === "time" ? "Select time" : "Select date";
  }

  if (mode === "time") {
    return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }

  if (mode === "datetime") {
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function toNativePickerMode(mode: PickerMode): "date" | "time" | "datetime" {
  if (mode === "time") return "time";
  if (mode === "datetime" && Platform.OS === "ios") return "datetime";
  return "date";
}

function defaultDisplay(mode: PickerMode): PickerDisplay {
  if (mode === "time") {
    return "clock";
  }

  if (mode === "datetime" && Platform.OS === "ios") {
    return "spinner";
  }

  return Platform.select({
    ios: "inline",
    android: "calendar",
    default: "default"
  }) as PickerDisplay;
}

function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const AppDatePicker: React.FC<AppDatePickerProps> = ({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  error,
  mode = "date",
  display,
  disabled = false,
  stacked = false,
  readOnly = false
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [androidStep, setAndroidStep] = useState<"date" | "time">("date");
  const resolvedDisplay = display ?? defaultDisplay(mode);
  const nativeMode = toNativePickerMode(mode);
  const displayLabel = useMemo(() => formatDateValue(value, mode), [value, mode]);

  if (readOnly) {
    return (
      <View style={[styles.container, stacked && styles.containerStacked]}>
        <LabelValueRow
          label={label}
          value={value == null ? "—" : displayLabel}
          layout="stacked"
          isLast
        />
        {error != null ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    );
  }

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (event.type === "dismissed" || selectedDate == null) {
      if (Platform.OS === "android") {
        setShowPicker(false);
        setAndroidStep("date");
      }
      return;
    }

    if (mode === "datetime" && Platform.OS === "android") {
      if (androidStep === "date") {
        const next = new Date(selectedDate);
        const base = value ?? new Date();
        next.setHours(base.getHours(), base.getMinutes(), 0, 0);
        onChange(next);
        setAndroidStep("time");
        // Keep picker open for the time step on Android by flipping mode next render.
        setShowPicker(true);
        return;
      }
      const merged = new Date(value ?? selectedDate);
      merged.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
      onChange(merged);
      setShowPicker(false);
      setAndroidStep("date");
      return;
    }

    if (Platform.OS === "android") {
      setShowPicker(false);
    }

    onChange(selectedDate);
  };

  if (Platform.OS === "web") {
    const webValue =
      value != null
        ? mode === "time"
          ? value.toTimeString().slice(0, 5)
          : mode === "datetime"
            ? toDatetimeLocalValue(value)
            : value.toISOString().slice(0, 10)
        : "";

    const webType = mode === "time" ? "time" : mode === "datetime" ? "datetime-local" : "date";

    return (
      <View style={[styles.container, stacked && styles.containerStacked]}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          style={[styles.input, error != null && styles.inputError]}
          value={webValue}
          editable={!disabled}
          placeholder={
            mode === "time" ? "Select time" : mode === "datetime" ? "Select date & time" : "Select date"
          }
          placeholderTextColor={theme.colors.textSecondary}
          // Web-only: native browser date/time picker
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          {...({ type: webType } as any)}
          onChangeText={text => {
            if (!text.trim()) {
              return;
            }

            let parsed: Date;
            if (mode === "time") {
              parsed = new Date(`1970-01-01T${text}:00`);
            } else if (mode === "datetime") {
              parsed = new Date(text);
            } else {
              parsed = new Date(`${text}T12:00:00`);
            }

            if (!Number.isNaN(parsed.getTime())) {
              onChange(parsed);
            }
          }}
        />
        {error != null ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    );
  }

  const showInlineIosCalendar =
    Platform.OS === "ios" && resolvedDisplay === "inline" && showPicker && mode !== "datetime";

  const activeNativeMode: "date" | "time" | "datetime" =
    mode === "datetime" && Platform.OS === "android"
      ? androidStep
      : nativeMode;

  const activeDisplay =
    mode === "datetime" && Platform.OS === "android" && androidStep === "time"
      ? "clock"
      : resolvedDisplay;

  return (
    <View style={[styles.container, stacked && styles.containerStacked]}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        style={[styles.input, styles.pressableInput, error != null && styles.inputError]}
        onPress={() => {
          setAndroidStep("date");
          setShowPicker(true);
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Text style={[styles.valueText, value == null && styles.placeholderText]}>
          {displayLabel}
        </Text>
        <Ionicons
          name={mode === "time" ? "time-outline" : "calendar-outline"}
          size={20}
          color={theme.colors.textSecondary}
        />
      </Pressable>

      {showInlineIosCalendar ? (
        <DateTimePicker
          value={value ?? new Date()}
          mode={activeNativeMode as "date" | "time"}
          display={activeDisplay}
          onChange={handleChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      ) : null}

      {showPicker && !showInlineIosCalendar && Platform.OS === "ios" ? (
        <DateTimePicker
          value={value ?? new Date()}
          mode={activeNativeMode}
          display={
            activeDisplay === "inline" ||
            activeDisplay === "spinner" ||
            activeDisplay === "default"
              ? activeDisplay
              : "spinner"
          }
          onChange={handleChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      ) : null}

      {showPicker && !showInlineIosCalendar && Platform.OS === "android" ? (
        <DateTimePicker
          value={value ?? new Date()}
          mode={mode === "datetime" ? androidStep : mode === "time" ? "time" : "date"}
          display={
            activeDisplay === "clock" ||
            activeDisplay === "calendar" ||
            activeDisplay === "spinner" ||
            activeDisplay === "default"
              ? activeDisplay
              : "default"
          }
          onChange={handleChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      ) : null}

      {error != null ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing(3)
  },
  containerStacked: {
    marginBottom: 0
  },
  label: {
    marginBottom: theme.spacing(2),
    color: theme.colors.text,
    fontWeight: "500",
    fontSize: 14
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface
  },
  pressableInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  valueText: {
    fontSize: 16,
    color: theme.colors.text,
    flex: 1
  },
  placeholderText: {
    color: theme.colors.textSecondary
  },
  inputError: {
    borderColor: theme.colors.error
  },
  errorText: {
    marginTop: theme.spacing(1),
    color: theme.colors.error,
    fontSize: 12
  }
});
