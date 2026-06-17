import React from "react";
import { ModuleHubScreen } from "@components/hub/ModuleHubScreen";
import { WORK_HUB_ITEMS } from "@config/hubMenuConfig";

export const WorkHubScreen: React.FC = () => (
  <ModuleHubScreen
    title="Work"
    subtitle="Attendance, tasks, leaves, and reviews"
    icon="briefcase-outline"
    items={WORK_HUB_ITEMS}
  />
);
