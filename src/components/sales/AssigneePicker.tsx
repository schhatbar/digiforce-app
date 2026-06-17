import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getSalesUserPicker, type SalesPickerUser } from "@api/salesApi";
import { theme } from "@theme/theme";

interface AssigneePickerProps {
  label?: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export const AssigneePicker: React.FC<AssigneePickerProps> = ({
  label = "Assignees",
  selectedIds,
  onChange
}) => {
  const { data: users = [] } = useQuery({
    queryKey: ["sales-user-picker"],
    queryFn: getSalesUserPicker
  });

  const toggle = (user: SalesPickerUser) => {
    if (selectedIds.includes(user.id)) {
      onChange(selectedIds.filter(id => id !== user.id));
    } else {
      onChange([...selectedIds, user.id]);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      {users.map(user => {
        const selected = selectedIds.includes(user.id);
        return (
          <Pressable
            key={user.id}
            onPress={() => toggle(user)}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
              {user.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing(2)
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  chip: {
    alignSelf: "flex-start",
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1),
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing(1),
    marginRight: theme.spacing(1)
  },
  chipSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  chipText: {
    fontSize: 14,
    color: theme.colors.text
  },
  chipTextSelected: {
    color: "#fff",
    fontWeight: "600"
  }
});
