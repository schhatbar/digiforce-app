import React from "react";
import { ModuleHubScreen } from "@components/hub/ModuleHubScreen";
import { SALES_HUB_ITEMS } from "@config/hubMenuConfig";

export const SalesHubScreen: React.FC = () => (
  <ModuleHubScreen
    title="Sales"
    subtitle="Leads, quotations, orders, clients and feedback"
    icon="trending-up-outline"
    items={SALES_HUB_ITEMS}
  />
);
