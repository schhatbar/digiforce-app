import type { HubChipId } from "@components/home/HubChipRow";
import type { MobileMenuItem } from "@config/mobileMenuConfig";
import type { MobileMenuSection } from "@hooks/useMobileMenu";

/** Maps home hub chips to mobileMenuConfig sectionIds */
const HUB_SECTION_IDS: Record<Exclude<HubChipId, "all">, string[]> = {
  sales: ["sales", "client_management"],
  work: ["work_management", "intern_onboarding"],
  hr: ["dashboard", "recruitment", "scheduling", "employee_management", "reports", "placement", "admin"]
};

export function filterSectionsByHub(
  sections: MobileMenuSection[],
  hub: HubChipId
): MobileMenuSection[] {
  if (hub === "all") {
    return sections;
  }
  const allowed = new Set(HUB_SECTION_IDS[hub]);
  return sections
    .filter(section => allowed.has(section.id))
    .map(section => ({ ...section, items: [...section.items] }));
}

export function filterItemsByHub(
  items: MobileMenuItem[],
  hub: HubChipId
): MobileMenuItem[] {
  if (hub === "all") {
    return items;
  }
  const allowed = new Set(HUB_SECTION_IDS[hub]);
  return items.filter(item => allowed.has(item.sectionId));
}

/** Preferred quick-action module ids in display order */
export const QUICK_ACTION_IDS = [
  "attendance",
  "my-leaves",
  "tasks",
  "daily-todo",
  "sales-leads",
  "my-reviews",
  "applications",
  "portal-overview"
] as const;
