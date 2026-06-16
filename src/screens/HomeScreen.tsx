import React, { useCallback } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { MenuModuleCard } from "@components/home/MenuModuleCard";
import { useMobileMenu } from "@hooks/useMobileMenu";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import type { MobileMenuItem } from "@config/mobileMenuConfig";
import type { RootStackParamList } from "@navigation/AppNavigator";
import { theme } from "@theme/theme";

export const HomeScreen: React.FC = () => {
  const tabNavigation = useNavigation();
  const { sections, hasImplementedModule, hasPendingModule } = useMobileMenu();
  const { tabBarHeight } = useLayoutInsets();

  const openModule = useCallback(
    (item: MobileMenuItem) => {
      if (!item.implemented || item.route == null) return;
      const parent = tabNavigation.getParent();
      if (parent == null) return;
      (parent as NativeStackNavigationProp<RootStackParamList>).navigate(item.route);
    },
    [tabNavigation]
  );

  return (
    <ScreenLayout>
      <View style={styles.container}>
        <ScreenHeader
        title="Home"
        subtitle="Modules available for your role"
        icon="home-outline"
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 16 }]}
      >
        {!hasImplementedModule && hasPendingModule ? (
          <View style={styles.banner}>
            <Text style={styles.bannerTitle}>Mobile access pending</Text>
            <Text style={styles.bannerText}>
              Your account has web permissions, but these modules are not built on mobile yet.
              Please contact your administrator for assistance.
            </Text>
          </View>
        ) : null}

        {hasImplementedModule && hasPendingModule ? (
          <Text style={styles.intro}>
            Open available modules below. Items marked with a lock are not on mobile yet — contact
            your administrator if you need them.
          </Text>
        ) : null}

        {sections.map(section => (
          <View key={section.id} style={styles.section}>
            {section.title != null && section.title !== "" ? (
              <Text style={styles.sectionTitle}>{section.title}</Text>
            ) : null}
            {section.items.map(item => (
              <MenuModuleCard
                key={item.id}
                label={item.label}
                icon={item.icon}
                implemented={item.implemented}
                onPress={item.implemented ? () => openModule(item) : undefined}
              />
            ))}
          </View>
        ))}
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
  banner: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing(3),
    marginBottom: theme.spacing(3)
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  bannerText: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textSecondary
  },
  intro: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(3)
  },
  section: {
    marginBottom: theme.spacing(2)
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: theme.spacing(2)
  }
});
