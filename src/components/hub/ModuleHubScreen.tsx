import React, { useCallback, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { HeaderAccountActions } from "@components/notifications/HeaderAccountActions";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SectionHeader } from "@components/ui/SectionHeader";
import { MenuModuleCard } from "@components/home/MenuModuleCard";
import { HubHeroBanner } from "@components/hub/HubHeroBanner";
import { HubGlanceTile } from "@components/hub/HubGlanceTile";
import { usePermissions } from "@hooks/usePermissions";
import { useRootStackNavigation, navigateRootStack } from "@hooks/useRootStackNavigation";
import type { HubMenuItem } from "@config/hubMenuConfig";
import { isHubItemVisible } from "@config/hubMenuConfig";
import { theme } from "@theme/theme";

interface ModuleHubScreenProps {
  title: string;
  subtitle: string;
  icon: string;
  items: HubMenuItem[];
}

const HUB_HIGHLIGHTS: Record<
  string,
  { icon: keyof typeof Ionicons.glyphMap; label: string }[]
> = {
  Sales: [
    { icon: "people-outline", label: "Pipeline & leads" },
    { icon: "map-outline", label: "On-site visits" },
    { icon: "document-text-outline", label: "Proposals" },
    { icon: "business-outline", label: "Clients" }
  ],
  Work: [
    { icon: "finger-print-outline", label: "Attendance" },
    { icon: "clipboard-outline", label: "Tasks" },
    { icon: "calendar-outline", label: "Leaves" }
  ],
  HR: [
    { icon: "briefcase-outline", label: "Jobs" },
    { icon: "person-outline", label: "Candidates" },
    { icon: "people-outline", label: "Employees" }
  ]
};

export const ModuleHubScreen: React.FC<ModuleHubScreenProps> = ({
  title,
  subtitle,
  icon,
  items
}) => {
  const rootNavigation = useRootStackNavigation();
  const { can, canAny } = usePermissions();

  const visibleItems = items.filter(item => isHubItemVisible(item, can, canAny));

  const openModule = useCallback(
    (item: HubMenuItem) => {
      navigateRootStack(rootNavigation, item.route);
    },
    [rootNavigation]
  );

  const primary = visibleItems[0] ?? null;
  const glanceItems = visibleItems.slice(0, 4);
  const listItems = visibleItems.slice(4);

  const highlights = useMemo(() => HUB_HIGHLIGHTS[title] ?? [], [title]);

  return (
    <ScreenLayout>
      <View style={styles.container}>
        <ScreenHeader
          title={title}
          subtitle={subtitle}
          icon={icon as keyof typeof Ionicons.glyphMap}
          showBack={false}
          right={<HeaderAccountActions />}
        />
        <ScreenScrollView contentContainerStyle={styles.content}>
          {visibleItems.length === 0 ? (
            <Text style={styles.empty}>
              No modules available for your role in this section.
            </Text>
          ) : (
            <>
              {primary != null ? (
                <View style={styles.block}>
                  <HubHeroBanner
                    title={primary.label}
                    subtitle={`Open ${primary.label.toLowerCase()} and keep moving from your phone.`}
                    ctaLabel={`Open ${primary.label}`}
                    onPress={() => openModule(primary)}
                    highlights={highlights.length > 0 ? highlights : undefined}
                  />
                </View>
              ) : null}

              {glanceItems.length > 0 ? (
                <View style={styles.block}>
                  <SectionHeader title={`${title} at a glance`} />
                  <View style={styles.glanceGrid}>
                    {glanceItems.map((item, index) => (
                      <HubGlanceTile
                        key={item.id}
                        label={item.label}
                        icon={item.icon}
                        index={index}
                        onPress={() => openModule(item)}
                      />
                    ))}
                  </View>
                </View>
              ) : null}

              {listItems.length > 0 ? (
                <View style={styles.block}>
                  <SectionHeader title="All modules" />
                  {listItems.map(item => (
                    <MenuModuleCard
                      key={item.id}
                      label={item.label}
                      icon={item.icon}
                      implemented
                      onPress={() => openModule(item)}
                    />
                  ))}
                </View>
              ) : null}
            </>
          )}
        </ScreenScrollView>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  content: {
    padding: theme.spacing(3),
    paddingBottom: theme.spacing(8)
  },
  block: {
    marginBottom: theme.spacing(4)
  },
  glanceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  empty: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textSecondary
  }
});
