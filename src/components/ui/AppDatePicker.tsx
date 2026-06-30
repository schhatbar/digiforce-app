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

function toNativePickerMode(mode: PickerMode): "date" | "time" {
  return mode === "time" ? "time" : "date";
}

function defaultDisplay(mode: PickerMode): PickerDisplay {
  if (mode === "time") {
    return "clock";
  }

  return Platform.select({
    ios: "inline",
    android: "calendar",
    default: "default"
  }) as PickerDisplay;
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
  stacked = false
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const resolvedDisplay = display ?? defaultDisplay(mode);
  const nativeMode = toNativePickerMode(mode);
  const displayLabel = useMemo(() => formatDateValue(value, mode), [value, mode]);

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
    }

    if (event.type === "dismissed" || selectedDate == null) {
      return;
    }

    onChange(selectedDate);
  };

  if (Platform.OS === "web") {
    const webValue =
      value != null
        ? mode === "time"
          ? value.toTimeString().slice(0, 5)
          : value.toISOString().slice(0, 10)
        : "";

    return (
      <View style={[styles.container, stacked && styles.containerStacked]}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          style={[styles.input, error != null && styles.inputError]}
          value={webValue}
          editable={!disabled}
          placeholder={mode === "time" ? "Select time" : "Select date"}
          placeholderTextColor={theme.colors.textSecondary}
          // Web-only: native browser date/time picker
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          {...({ type: mode === "time" ? "time" : "date" } as any)}
          onChangeText={text => {
            if (!text.trim()) {
              return;
            }

            const parsed =
              mode === "time"
                ? new Date(`1970-01-01T${text}:00`)
                : new Date(`${text}T12:00:00`);

            if (!Number.isNaN(parsed.getTime())) {
              onChange(parsed);
            }
          }}
        />
        {error != null ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    );
  }

  const showInlineIosCalendar = Platform.OS === "ios" && resolvedDisplay === "inline" && showPicker;

  return (
    <View style={[styles.container, stacked && styles.containerStacked]}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        style={[styles.input, styles.pressableInput, error != null && styles.inputError]}
        onPress={() => setShowPicker(true)}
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
          mode={nativeMode}
          display={resolvedDisplay}
          onChange={handleChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      ) : null}

      {showPicker && !showInlineIosCalendar ? (
        <DateTimePicker
          value={value ?? new Date()}
          mode={nativeMode}
          display={resolvedDisplay}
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
