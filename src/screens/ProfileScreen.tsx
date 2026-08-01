import React, { useMemo } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@hooks/useAuth";
import { Avatar } from "@components/ui/Avatar";
import { AppCard } from "@components/ui/AppCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { ProfileActionRow } from "@components/profile/ProfileActionRow";
import { ProfileInfoRow } from "@components/profile/ProfileInfoRow";
import { ThemePresetPicker } from "@components/profile/ThemePresetPicker";
import { useMobileMenu } from "@hooks/useMobileMenu";
import { useAppTheme } from "@hooks/useAppTheme";
import { APP_NAME } from "@config/appConfig";
import { getApiBaseUrl } from "@config/env";
import { formatUserRoleLabels, getUserRoleLabels } from "@utils/formatUserRoles";
import { theme } from "@theme/theme";

function AccessStat({
  value,
  label,
  tone
}: {
  value: number;
  label: string;
  tone: "primary" | "muted" | "warning";
}) {
  const { theme: appTheme } = useAppTheme();
  const toneStyles = {
    primary: { bg: appTheme.colors.primaryLight, fg: appTheme.colors.primaryDark },
    muted: { bg: appTheme.colors.chipInactiveBg, fg: appTheme.colors.textSecondary },
    warning: { bg: "#FEF3C7", fg: "#B45309" }
  }[tone];

  return (
    <View style={[styles.stat, { backgroundColor: toneStyles.bg }]}>
      <Text style={[styles.statValue, { color: toneStyles.fg }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: toneStyles.fg }]}>{label}</Text>
    </View>
  );
}

export const ProfileScreen: React.FC = () => {
  const { user, logout, loading } = useAuth();
  const { theme: appTheme } = useAppTheme();
  const {
    hasAnyMenuAccess,
    hasImplementedModule,
    hasPendingModule,
    implementedItems,
    pendingItems
  } = useMobileMenu();

  const roleLabels = useMemo(() => getUserRoleLabels(user), [user]);
  const helpUrl = getApiBaseUrl().replace(/\/api\/?$/, "") + "/help";

  if (user == null) {
    return null;
  }

  const accessHint = !hasAnyMenuAccess
    ? "No modules assigned yet"
    : hasImplementedModule && hasPendingModule
      ? `${implementedItems.length} on mobile · ${pendingItems.length} web only`
      : hasImplementedModule
        ? `${implementedItems.length} module${implementedItems.length === 1 ? "" : "s"} on mobile`
        : `${pendingItems.length} permission${pendingItems.length === 1 ? "" : "s"} · mobile pending`;

  return (
    <ScreenLayout>
      <View style={[styles.screen, { backgroundColor: appTheme.colors.background }]}>
        <ScreenHeader
          title="Profile"
          subtitle="Account & mobile access"
          icon="person-circle-outline"
          showBack={false}
        />
        <ScreenScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.container}
        >
        <View
          style={[
            styles.hero,
            {
              borderColor: `${appTheme.colors.primary}33`,
              shadowColor: appTheme.colors.primary
            }
          ]}
        >
          <View style={[styles.heroGlow, { backgroundColor: appTheme.colors.primaryLight }]} />
          <View style={[styles.avatarRing, { borderColor: appTheme.colors.primaryLight }]}>
            <Avatar name={user.name} avatarUrl={user.avatarUrl} size={88} />
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>

          {roleLabels.length > 0 ? (
            <View style={styles.rolesWrap}>
              {roleLabels.map(label => (
                <View
                  key={label}
                  style={[
                    styles.roleBadge,
                    {
                      backgroundColor: appTheme.colors.primaryLight,
                      borderColor: `${appTheme.colors.primary}22`
                    }
                  ]}
                >
                  <Text style={[styles.roleText, { color: appTheme.colors.primaryDark }]}>
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.noRoleBadge}>
              <Ionicons name="alert-circle-outline" size={14} color={theme.colors.warning} />
              <Text style={styles.noRoleText}>No roles assigned</Text>
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>Account</Text>
        <AppCard style={styles.sectionCard}>
          <ProfileInfoRow icon="mail-outline" label="Email" value={user.email} />
          <ProfileInfoRow icon="shield-checkmark-outline" label="Roles" value={formatUserRoleLabels(user)} />
          <ProfileInfoRow icon="phone-portrait-outline" label="App" value={APP_NAME} isLast />
        </AppCard>

        <Text style={styles.sectionTitle}>Mobile access</Text>
        <AppCard style={styles.sectionCard}>
          <View style={styles.accessHeader}>
            <View
              style={[styles.accessIconWrap, { backgroundColor: appTheme.colors.primaryLight }]}
            >
              <Ionicons name="grid-outline" size={22} color={appTheme.colors.primary} />
            </View>
            <View style={styles.accessTextCol}>
              <Text style={styles.accessTitle}>Module permissions</Text>
              <Text style={styles.accessHint}>{accessHint}</Text>
            </View>
          </View>

          {hasAnyMenuAccess ? (
            <View style={styles.statsRow}>
              <AccessStat value={implementedItems.length} label="On mobile" tone="primary" />
              <AccessStat value={pendingItems.length} label="Web only" tone={pendingItems.length > 0 ? "warning" : "muted"} />
              <AccessStat value={implementedItems.length + pendingItems.length} label="Total" tone="muted" />
            </View>
          ) : null}
        </AppCard>

        {!hasAnyMenuAccess ? (
          <View style={styles.noticeCard}>
            <View style={styles.noticeIconWrap}>
              <Ionicons name="lock-closed-outline" size={20} color={theme.colors.warning} />
            </View>
            <View style={styles.noticeBody}>
              <Text style={styles.noticeTitle}>No modules available</Text>
              <Text style={styles.noticeText}>
                Your account does not have access to any mobile modules yet. Contact your
                administrator to assign roles and permissions.
              </Text>
            </View>
          </View>
        ) : null}

        {hasAnyMenuAccess && !hasImplementedModule && hasPendingModule ? (
          <View
            style={[
              styles.noticeCard,
              {
                backgroundColor: appTheme.colors.primaryLight,
                borderColor: `${appTheme.colors.primary}33`
              }
            ]}
          >
            <View style={[styles.noticeIconWrap, styles.noticeIconWrapInfo]}>
              <Ionicons name="information-circle-outline" size={20} color={appTheme.colors.primary} />
            </View>
            <View style={styles.noticeBody}>
              <Text style={styles.noticeTitle}>Mobile access pending</Text>
              <Text style={styles.noticeText}>
                You have web permissions, but those modules are not available in the mobile app yet.
              </Text>
            </View>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Appearance</Text>
        <AppCard style={[styles.sectionCard, styles.themeCard]}>
          <ThemePresetPicker />
        </AppCard>

        <Text style={styles.sectionTitle}>Actions</Text>
        <ProfileActionRow
          icon="help-circle-outline"
          label="Open Help"
          hint="Opens the web help guide in your browser"
          onPress={() => void Linking.openURL(helpUrl)}
        />
        <ProfileActionRow
          icon="log-out-outline"
          label="Log out"
          hint="Sign out of this device"
          variant="danger"
          onPress={() => void logout()}
          loading={loading}
        />
        </ScreenScrollView>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing(4),
    paddingTop: theme.spacing(3)
  },
  hero: {
    position: "relative",
    overflow: "hidden",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}33`,
    paddingVertical: theme.spacing(5),
    paddingHorizontal: theme.spacing(4),
    marginBottom: theme.spacing(4),
    shadowColor: theme.colors.primary,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3
  },
  heroGlow: {
    position: "absolute",
    top: -50,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: theme.colors.primaryLight,
    opacity: 0.7
  },
  avatarRing: {
    padding: 4,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: theme.colors.primaryLight,
    backgroundColor: theme.colors.surface,
    marginBottom: theme.spacing(3)
  },
  name: {
    fontSize: 24,
    fontWeight: "800",
    color: theme.colors.text,
    letterSpacing: -0.4,
    textAlign: "center"
  },
  email: {
    marginTop: theme.spacing(1),
    fontSize: 15,
    color: theme.colors.textSecondary,
    textAlign: "center"
  },
  rolesWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: theme.spacing(1.5),
    marginTop: theme.spacing(3)
  },
  roleBadge: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(1.25),
    borderRadius: 999,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}22`
  },
  roleText: {
    color: theme.colors.primaryDark,
    fontSize: 13,
    fontWeight: "700"
  },
  noRoleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(1),
    marginTop: theme.spacing(3),
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(1.25),
    borderRadius: 999,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A"
  },
  noRoleText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#B45309"
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: theme.spacing(2)
  },
  sectionCard: {
    marginBottom: theme.spacing(4),
    paddingHorizontal: theme.spacing(3),
    paddingVertical: 0
  },
  themeCard: {
    paddingVertical: theme.spacing(3)
  },
  accessHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(3),
    paddingVertical: theme.spacing(3),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  accessIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center"
  },
  accessTextCol: {
    flex: 1
  },
  accessTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text
  },
  accessHint: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary
  },
  statsRow: {
    flexDirection: "row",
    gap: theme.spacing(2),
    paddingVertical: theme.spacing(3)
  },
  stat: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: theme.spacing(2.5),
    paddingHorizontal: theme.spacing(2),
    alignItems: "center"
  },
  statValue: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.3
  },
  statLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3,
    textAlign: "center"
  },
  noticeCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(3),
    backgroundColor: "#FFFBEB",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#FDE68A",
    padding: theme.spacing(3),
    marginBottom: theme.spacing(4)
  },
  noticeCardInfo: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: `${theme.colors.primary}33`
  },
  noticeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center"
  },
  noticeIconWrapInfo: {
    backgroundColor: theme.colors.surface
  },
  noticeBody: {
    flex: 1
  },
  noticeTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(0.5)
  },
  noticeText: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textSecondary
  }
});
