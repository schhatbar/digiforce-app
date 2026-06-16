import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Avatar } from "@components/ui/Avatar";
import { theme } from "@theme/theme";
import type { Comment } from "@types/domain";

interface CommentItemProps {
  comment: Comment;
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      dateStyle: "short",
      timeStyle: "short"
    });
  } catch {
    return "";
  }
}

export const CommentItem: React.FC<CommentItemProps> = ({ comment }) => {
  const { author, body, createdAt } = comment;
  return (
    <View style={styles.container}>
      <Avatar name={author.name} avatarUrl={author.avatarUrl} size={36} />
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.author}>{author.name}</Text>
          <Text style={styles.date}>{formatDateTime(createdAt)}</Text>
        </View>
        <Text style={styles.body}>{body}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    marginBottom: theme.spacing(3),
    paddingBottom: theme.spacing(3),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  content: {
    flex: 1,
    marginLeft: theme.spacing(2)
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.spacing(1)
  },
  author: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text,
    marginRight: theme.spacing(2)
  },
  date: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  body: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  }
});
