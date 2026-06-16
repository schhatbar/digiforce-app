import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { theme } from "@theme/theme";
import type { Tag as TagType } from "@types/domain";

interface TagProps {
  tag: TagType;
}

export const Tag: React.FC<TagProps> = ({ tag }) => {
  const bg = tag.color ?? theme.colors.border;
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <Text style={styles.text}>{tag.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1),
    borderRadius: 6,
    alignSelf: "flex-start",
    marginRight: theme.spacing(1),
    marginBottom: theme.spacing(1)
  },
  text: {
    color: theme.colors.text,
    fontSize: 12,
    fontWeight: "500"
  }
});
