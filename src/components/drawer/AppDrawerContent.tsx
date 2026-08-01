import React, { useCallback, useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import Constants from "expo-constants";
import { DigiForceLogo } from "@components/ui/DigiForceLogo";
import { DrawerMenuRow } from "@components/drawer/DrawerMenuRow";
import { useAuth } from "@hooks/useAuth";
import { useAppDrawer } from "@hooks/useAppDrawer";
import { useMobileMenu } from "@hooks/useMobileMenu";
import { navigationRef } from "@navigation/navigationRef";
import { APP_NAME } from "@config/appConfig";
import { getApiBaseUrl } from "@config/env";
import type { MobileMenuItem } from "@config/mobileMenuConfig";
import type { MobileStackRoute } from "@navigation/routes";
import { theme } from "@theme/theme";

function appVersionLabel(): string {
  const version =
    Constants.expoConfig?.version ??
    Constants.nativeAppVersion ??
    "1.0.0";
  return `Version ${version}`;
}

function navigateStack(route: MobileStackRoute): void {
  if (navigationRef.isReady()) {
    navigationRef.navigate(route as never);
  }
}

function navigateProfileTab(): void {
  if (navigationRef.isReady()) {
    navigationRef.navigate("Main", { screen: "ProfileTab" });
  }
}

export const AppDrawerContent: React.FC = () => {
  const { user, logout, loading } = useAuth();
  const { closeDrawer } = useAppDrawer();
  const { sections } = useMobileMenu();
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const helpUrl = getApiBaseUrl().replace(/\/api\/?$/, "") + "/help";

  const toggleSection = useCallback((sectionId: string) => {
    setExpandedIds(prev => ({ ...prev, [sectionId]: !prev[sectionId] }));
  }, []);

  const openProfile = useCallback(() => {
    closeDrawer();
    navigateProfileTab();
  }, [closeDrawer]);

  const openHelp = useCallback(() => {
    closeDrawer();
    void Linking.openURL(helpUrl);
  }, [closeDrawer, helpUrl]);

  const openModule = useCallback(
    (item: MobileMenuItem) => {
      if (!item.implemented || item.route == null) return;
      closeDrawer();
      navigateStack(item.route);
    },
    [closeDrawer]
  );

  const onLogout = useCallback(() => {
    closeDrawer();
    void logout();
  }, [closeDrawer, logout]);

  if (user == null) {
    return null;
  }

  return (
    <View style={styles.root}>
      <View style={styles.headerTop}>
        <DigiForceLogo size={40} />
      </View>

      <View style={styles.userBlock}>
        <Text style={styles.userName} numberOfLines={2}>
          {user.name}
        </Text>
        <Text style={styles.userMeta} numberOfLines={1}>
          {user.email}
        </Text>
        <Pressable onPress={openProfile} accessibilityRole="link" hitSlop={8}>
          <Text style={styles.link}>View Profile</Text>
        </Pressable>
      </View>

      <View style={styles.supportRow}>
        <Text style={styles.supportText}>Need help? </Text>
        <Pressable onPress={openHelp} accessibilityRole="link" hitSlop={8}>
          <Text style={styles.link}>Open Help</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {sections.map(section => {
          const title = section.title != null && section.title !== "" ? section.title : "Dashboard";
          const expanded = expandedIds[section.id] === true;
          return (
            <View key={section.id}>
              <DrawerMenuRow
                icon={section.items[0]?.icon ?? "grid-outline"}
                title={title}
                subtitle={
                  expanded
                    ? undefined
                    : `${section.items.length} item${section.items.length === 1 ? "" : "s"}`
                }
                expandable
                expanded={expanded}
                onPress={() => toggleSection(section.id)}
              />
              {expanded
                ? section.items.map(item => (
                    <View key={item.id} style={styles.childRow}>
                      <DrawerMenuRow
                        icon={item.implemented ? item.icon : "lock-closed-outline"}
                        title={item.label}
                        subtitle={
                          item.implemented
                            ? "Open in mobile app"
                            : "Not available on mobile yet"
                        }
                        disabled={!item.implemented}
                        onPress={
                          item.implemented ? () => openModule(item) : undefined
                        }
                      />
                    </View>
                  ))
                : null}
            </View>
          );
        })}

        <DrawerMenuRow
          icon="help-circle-outline"
          title="Help"
          subtitle="Guides and how DigiForce works"
          onPress={openHelp}
        />
        <DrawerMenuRow
          icon="log-out-outline"
          title="Log Out"
          subtitle={loading ? "Signing out…" : "Sign out of this device"}
          onPress={onLogout}
          danger
          showDivider={false}
        />
      </ScrollView>

      <Text style={styles.version}>{appVersionLabel()}</Text>
      <Text style={styles.brandFooter}>{APP_NAME}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.surface
  },
  headerTop: {
    paddingHorizontal: theme.spacing(4),
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(2)
  },
  userBlock: {
    paddingHorizontal: theme.spacing(4),
    paddingBottom: theme.spacing(2)
  },
  userName: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: 4
  },
  userMeta: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  link: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.link
  },
  supportRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    paddingHorizontal: theme.spacing(4),
    paddingBottom: theme.spacing(3),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border
  },
  supportText: {
    fontSize: 14,
    color: theme.colors.text
  },
  scroll: {
    flex: 1
  },
  scrollContent: {
    paddingBottom: theme.spacing(4)
  },
  childRow: {
    backgroundColor: theme.colors.background,
    paddingLeft: theme.spacing(2)
  },
  version: {
    textAlign: "center",
    fontSize: 12,
    color: theme.colors.textSecondary,
    paddingTop: theme.spacing(2)
  },
  brandFooter: {
    textAlign: "center",
    fontSize: 11,
    color: theme.colors.sectionLabel,
    paddingBottom: theme.spacing(3)
  }
});
