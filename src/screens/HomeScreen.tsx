import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SectionHeader } from "@components/ui/SectionHeader";
import { ClaySurface } from "@components/ui/ClaySurface";
import { MenuModuleCard } from "@components/home/MenuModuleCard";
import { HomeTopBar } from "@components/home/HomeTopBar";
import { HubChipRow, type HubChipId } from "@components/home/HubChipRow";
import { FeaturedFocusCard } from "@components/home/FeaturedFocusCard";
import { HomeStatusCard } from "@components/home/HomeStatusCard";
import { ProductTile } from "@components/home/ProductTile";
import { QuickActionItem } from "@components/home/QuickActionItem";
import { useMobileMenu } from "@hooks/useMobileMenu";
import { useAppDrawer } from "@hooks/useAppDrawer";
import { usePermissions } from "@hooks/usePermissions";
import { useAuth } from "@hooks/useAuth";
import { useAppTheme } from "@hooks/useAppTheme";
import { useRootStackNavigation, navigateRootStack } from "@hooks/useRootStackNavigation";
import type { MobileMenuItem } from "@config/mobileMenuConfig";
import type { MainTabParamList } from "@navigation/routes";
import { filterItemsByHub, QUICK_ACTION_IDS } from "@utils/homeHubFilter";

const SHORTCUT_LIMIT = 9;
const QUICK_ACTION_LIMIT = 8;

export const HomeScreen: React.FC = () => {
  const rootNavigation = useRootStackNavigation();
  const tabNavigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const { openDrawer } = useAppDrawer();
  const { user } = useAuth();
  const { theme: appTheme } = useAppTheme();
  const {
    implementedItems,
    pendingItems,
    hasImplementedModule,
    hasPendingModule
  } = useMobileMenu();
  const { canViewPortalOverview, canViewAttendance, canViewMyLeaves } = usePermissions();
  const [hub, setHub] = useState<HubChipId>("all");

  const filteredImplemented = useMemo(
    () => filterItemsByHub(implementedItems, hub),
    [implementedItems, hub]
  );
  const filteredPending = useMemo(
    () => filterItemsByHub(pendingItems, hub),
    [pendingItems, hub]
  );

  const shortcuts = useMemo(
    () => filteredImplemented.slice(0, SHORTCUT_LIMIT),
    [filteredImplemented]
  );

  const moreModules = useMemo(
    () => filteredImplemented.slice(SHORTCUT_LIMIT),
    [filteredImplemented]
  );

  const quickActions = useMemo(() => {
    const byId = new Map(filteredImplemented.map(item => [item.id, item]));
    const preferred = QUICK_ACTION_IDS.map(id => byId.get(id)).filter(
      (item): item is MobileMenuItem => item != null
    );
    if (preferred.length >= QUICK_ACTION_LIMIT) {
      return preferred.slice(0, QUICK_ACTION_LIMIT);
    }
    const preferredIds = new Set(preferred.map(item => item.id));
    const rest = filteredImplemented.filter(item => !preferredIds.has(item.id));
    return [...preferred, ...rest].slice(0, QUICK_ACTION_LIMIT);
  }, [filteredImplemented]);

  const openModule = useCallback(
    (item: MobileMenuItem) => {
      if (!item.implemented || item.route == null) return;
      navigateRootStack(rootNavigation, item.route);
    },
    [rootNavigation]
  );

  const focus = useMemo(() => {
    if (canViewPortalOverview) {
      return {
        tag: "Overview",
        headline: "Your workspace snapshot is ready",
        body: "Review KPIs, pipeline health, and team activity in one place.",
        ctaLabel: "Open Portal Overview",
        route: "PortalOverview" as const
      };
    }
    if (canViewAttendance) {
      return {
        tag: "Attendance",
        headline: "Ready to check in for today?",
        body: "Clock in when you arrive at the office. Location is verified automatically.",
        ctaLabel: "Open Attendance",
        route: "AttendanceScreen" as const
      };
    }
    if (canViewMyLeaves) {
      return {
        tag: "Leave",
        headline: "Plan time off from your phone",
        body: "Check balances and submit leave requests without opening the web portal.",
        ctaLabel: "Open My Leaves",
        route: "MyLeavesScreen" as const
      };
    }
    const first = implementedItems.find(item => item.route != null);
    if (first?.route != null) {
      return {
        tag: "Quick start",
        headline: `Jump into ${first.label}`,
        body: "Your DigiForce modules are ready — get work done on the go.",
        ctaLabel: `Open ${first.label}`,
        route: first.route
      };
    }
    return null;
  }, [canViewPortalOverview, canViewAttendance, canViewMyLeaves, implementedItems]);

  const statusTitle = useMemo(() => {
    const count = filteredImplemented.length;
    if (count === 0) return "No mobile modules yet";
    return `DigiForce · ${count} service${count === 1 ? "" : "s"}`;
  }, [filteredImplemented.length]);

  const statusSubtitle = useMemo(() => {
    if (filteredPending.length > 0) {
      return `${filteredPending.length} action${filteredPending.length === 1 ? "" : "s"} pending`;
    }
    if (hasImplementedModule) return "All clear · manage services";
    return "Contact your administrator";
  }, [filteredPending.length, hasImplementedModule]);

  return (
    <ScreenLayout>
      <View style={[styles.container, { backgroundColor: appTheme.colors.clayCanvas }]}>
        <HomeTopBar
          onMenuPress={openDrawer}
          onProfilePress={() => tabNavigation.navigate("ProfileTab")}
        />

        <ScreenScrollView contentContainerStyle={styles.content}>
          <HubChipRow selectedId={hub} onSelect={setHub} />

          {!hasImplementedModule && hasPendingModule ? (
            <ClaySurface
              radius={appTheme.radius.xl}
              padding={appTheme.spacing(3)}
              style={styles.banner}
            >
              <Text style={[styles.bannerTitle, { color: appTheme.colors.text }]}>
                Mobile access pending
              </Text>
              <Text style={[styles.bannerText, { color: appTheme.colors.textSecondary }]}>
                Your account has web permissions, but these modules are not built on mobile yet.
              </Text>
            </ClaySurface>
          ) : null}

          {focus != null ? (
            <View style={styles.section}>
              <FeaturedFocusCard
                tag={focus.tag}
                meta={user?.email}
                headline={focus.headline}
                body={focus.body}
                ctaLabel={focus.ctaLabel}
                onPress={() => navigateRootStack(rootNavigation, focus.route)}
              />
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionHeader title="My services" />
            <HomeStatusCard
              title={statusTitle}
              subtitle={statusSubtitle}
              onPress={openDrawer}
            />
          </View>

          {shortcuts.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Shortcuts"
                actionLabel={
                  moreModules.length > 0 || filteredPending.length > 0 ? "View all" : undefined
                }
                onActionPress={
                  moreModules.length > 0 || filteredPending.length > 0 ? openDrawer : undefined
                }
              />
              <View style={styles.productGrid}>
                {shortcuts.map(item => (
                  <ProductTile
                    key={item.id}
                    label={item.label}
                    icon={item.icon}
                    onPress={() => openModule(item)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {quickActions.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title="Quick actions" />
              <View style={styles.quickGrid}>
                {quickActions.map(item => (
                  <QuickActionItem
                    key={item.id}
                    label={item.label}
                    icon={item.icon}
                    onPress={() => openModule(item)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {(moreModules.length > 0 || filteredPending.length > 0) && (
            <View style={styles.section}>
              <SectionHeader title="More modules" />
              {moreModules.map(item => (
                <MenuModuleCard
                  key={item.id}
                  label={item.label}
                  icon={item.icon}
                  implemented
                  onPress={() => openModule(item)}
                />
              ))}
              {filteredPending.map(item => (
                <MenuModuleCard
                  key={item.id}
                  label={item.label}
                  icon={item.icon}
                  implemented={false}
                />
              ))}
            </View>
          )}
        </ScreenScrollView>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  content: {
    paddingTop: 8,
    paddingBottom: 24
  },
  section: {
    paddingHorizontal: 12,
    marginTop: 20
  },
  banner: {
    marginHorizontal: 12,
    marginTop: 16
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6
  },
  bannerText: {
    fontSize: 14,
    lineHeight: 20
  },
  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap"
  }
});
