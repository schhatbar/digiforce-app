import React from "react";
import { useQuery } from "@tanstack/react-query";
import { getMyOnboardingChecklist } from "@api/onboardingApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";

export const MyInternOnboardingScreen: React.FC = () => {
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["my-onboarding"],
    queryFn: getMyOnboardingChecklist
  });
  return (
    <EntityListScreen
      title="My Program"
      subtitle="Onboarding checklist"
      icon="rocket-outline"
      items={data.map(t => ({
        id: t.id,
        title: t.title,
        subtitle: t.dueDate,
        meta: t.status
      }))}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={() => undefined}
    />
  );
};
