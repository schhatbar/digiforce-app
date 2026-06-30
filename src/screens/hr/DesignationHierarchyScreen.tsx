import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getDesignationTree, type DesignationNode } from "@api/employeesApi";
import { AppCard } from "@components/ui/AppCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { theme } from "@theme/theme";

function TreeNode({ node, depth }: { node: DesignationNode; depth: number }) {
  return (
    <View style={{ marginLeft: depth * 16, marginBottom: theme.spacing(1) }}>
      <Text style={styles.nodeTitle}>{node.title}</Text>
      {(node.children ?? []).map(child => (
        <TreeNode key={child.id} node={child} depth={depth + 1} />
      ))}
    </View>
  );
}

export const DesignationHierarchyScreen: React.FC = () => {
  const { data = [], isLoading } = useQuery({
    queryKey: ["designation-tree"],
    queryFn: getDesignationTree
  });
  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }
  return (
    <ScreenLayout>
      <ScreenScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Designation Hierarchy" subtitle="Read-only tree" icon="git-network-outline" />
        <AppCard>
          {data.length === 0 ? (
            <Text style={styles.empty}>No hierarchy data.</Text>
          ) : (
            data.map(node => <TreeNode key={node.id} node={node} depth={0} />)
          )}
        </AppCard>
      </ScreenScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: { padding: theme.spacing(3) },
  nodeTitle: { fontSize: 15, fontWeight: "600", color: theme.colors.text },
  empty: { color: theme.colors.textSecondary }
});
