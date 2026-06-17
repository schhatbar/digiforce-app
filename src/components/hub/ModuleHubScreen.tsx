import React, { useCallback } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { MenuModuleCard } from "@components/home/MenuModuleCard";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import type { HubMenuItem } from "@config/hubMenuConfig";
import { isHubItemVisible } from "@config/hubMenuConfig";
import type { RootStackParamList } from "@navigation/routes";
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
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { can, canAny } = usePermissions();
  const { tabBarHeight } = useLayoutInsets();

  const visibleItems = items.filter(item => isHubItemVisible(item, can, canAny));

  const openModule = useCallback(
    (item: HubMenuItem) => {
      const nav = navigation.navigate as (screen: HubMenuItem["route"]) => void;
      nav(item.route);
    },
    [navigation]
  );

  return (
    <ScreenLayout>
      <View style={styles.container}>
        <ScreenHeader title={title} subtitle={subtitle} icon={icon as keyof typeof Ionicons.glyphMap} />
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 16 }]}>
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
        </ScrollView>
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
