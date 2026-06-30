import React, { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { MenuModuleCard } from "@components/home/MenuModuleCard";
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

  return (
    <ScreenLayout>
      <View style={styles.container}>
        <ScreenHeader
          title={title}
          subtitle={subtitle}
          icon={icon as keyof typeof Ionicons.glyphMap}
          showBack={false}
        />
        <ScreenScrollView contentContainerStyle={styles.content}>
          {visibleItems.length === 0 ? (
            <Text style={styles.empty}>
              No modules available for your role in this section.
            </Text>
          ) : (
            visibleItems.map(item => (
              <MenuModuleCard
                key={item.id}
                label={item.label}
                icon={item.icon}
                implemented
                onPress={() => openModule(item)}
              />
            ))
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
    padding: theme.spacing(3)
  },
  empty: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textSecondary
  }
});
