import React from "react";
import { ScrollView, StyleSheet, Text, View, Linking } from "react-native";
import { useAuth } from "@hooks/useAuth";
import { Avatar } from "@components/ui/Avatar";
import { AppButton } from "@components/ui/AppButton";
import { EmptyState } from "@components/ui/EmptyState";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useMobileMenu } from "@hooks/useMobileMenu";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { getApiBaseUrl } from "@config/env";
import { getUserRoleLabels } from "@utils/formatUserRoles";
import { theme } from "@theme/theme";

export const ProfileScreen: React.FC = () => {
  const { user, logout, loading } = useAuth();
  const { hasAnyMenuAccess } = useMobileMenu();
  const { tabBarHeight } = useLayoutInsets();

  if (user == null) {
    return null;
  }

  const roleLabels = getUserRoleLabels(user);
  const helpUrl = getApiBaseUrl().replace(/\/api\/?$/, "") + "/help";

  return (
    <ScreenLayout variant="content">
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: tabBarHeight + 16 }]}>
      <View style={styles.card}>
        <Avatar
          name={user.name}
          avatarUrl={user.avatarUrl}
          size={80}
        />
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>
        <View style={styles.rolesWrap}>
          {roleLabels.map(label => (
            <View key={label} style={styles.roleBadge}>
              <Text style={styles.roleText}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      {!hasAnyMenuAccess ? (
        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>No modules available</Text>
          <Text style={styles.noticeText}>
            Your account does not have access to any mobile modules yet. Please contact your
            administrator for assistance.
          </Text>
        </View>
      ) : null}

      {roleLabels.length === 0 ? (
        <EmptyState
          title="No roles assigned"
          message="Contact your administrator if you need access to modules."
        />
      ) : null}

      <View style={styles.actions}>
        <AppButton
          label="Open Help (web)"
          onPress={() => void Linking.openURL(helpUrl)}
          variant="outline"
        />
        <AppButton
          label="Log out"
          onPress={() => void logout()}
          loading={loading}
        />
      </View>
    </ScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: theme.colors.background,
    padding: theme.spacing(4)
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    padding: theme.spacing(5),
    alignItems: "center",
    marginBottom: theme.spacing(4),
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  name: {
    fontSize: 22,
    fontWeight: "700",
    color: theme.colors.text,
    marginTop: theme.spacing(3),
    marginBottom: theme.spacing(1)
  },
  email: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2)
  },
  rolesWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: theme.spacing(1)
  },
  roleBadge: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(1),
    borderRadius: 999
  },
  roleText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600"
  },
  actions: {
    marginTop: theme.spacing(2)
  },
  noticeCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing(3),
    marginBottom: theme.spacing(3)
  },
  noticeTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  noticeText: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textSecondary
  }
});
