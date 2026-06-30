import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getSalesUserPicker, type SalesPickerUser } from "@api/salesApi";
import { theme } from "@theme/theme";

interface AssigneePickerProps {
  label?: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  embedded?: boolean;
}

export const AssigneePicker: React.FC<AssigneePickerProps> = ({
  label = "Assignees",
  selectedIds,
  onChange,
  embedded = false
}) => {
  const { data: users = [] } = useQuery({
    queryKey: ["sales-user-picker", selectedIds],
    queryFn: () => getSalesUserPicker({ salesOnly: true, includeIds: selectedIds })
  });

  const toggle = (user: SalesPickerUser) => {
    if (selectedIds.includes(user.id)) {
      onChange(selectedIds.filter(id => id !== user.id));
    } else {
      onChange([...selectedIds, user.id]);
    }
  };

  return (
    <View style={[styles.wrap, embedded && styles.wrapEmbedded]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chipRow}>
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
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing(2)
  },
  wrapEmbedded: {
    marginBottom: 0
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2)
  },
  chip: {
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  chipSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  chipText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  chipTextSelected: {
    color: "#fff"
  }
});
