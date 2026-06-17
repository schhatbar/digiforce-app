import React from "react";
import { ModuleHubScreen } from "@components/hub/ModuleHubScreen";
import { HR_HUB_ITEMS } from "@config/hubMenuConfig";

export const HrHubScreen: React.FC = () => (
  <ModuleHubScreen
    title="HR"
    subtitle="Recruitment, people operations, and reports"
    icon="people-outline"
    items={HR_HUB_ITEMS}
  />
);
