import { useMemo } from "react";
import {
  MOBILE_MENU_ITEMS,
  isMobileMenuItemVisible,
  type MobileMenuItem
} from "@config/mobileMenuConfig";
import { usePermissions } from "@hooks/usePermissions";

export interface MobileMenuSection {
  id: string;
  title: string | null;
  items: MobileMenuItem[];
}

export function useMobileMenu() {
  const { can, canAny } = usePermissions();

  return useMemo(() => {
    const visibleItems = MOBILE_MENU_ITEMS.filter(item =>
      isMobileMenuItemVisible(item, can, canAny)
    );

    const implementedItems = visibleItems.filter(item => item.implemented);
    const pendingItems = visibleItems.filter(item => !item.implemented);

    const sectionMap = new Map<string, MobileMenuSection>();
    for (const item of visibleItems) {
      const existing = sectionMap.get(item.sectionId);
      if (existing != null) {
        existing.items.push(item);
      } else {
        sectionMap.set(item.sectionId, {
          id: item.sectionId,
          title: item.sectionTitle,
          items: [item]
        });
      }
    }

    const sections = Array.from(sectionMap.values());

    return {
      sections,
      visibleItems,
      implementedItems,
      pendingItems,
      hasAnyMenuAccess: visibleItems.length > 0,
      hasImplementedModule: implementedItems.length > 0,
      hasPendingModule: pendingItems.length > 0
    };
  }, [can, canAny]);
}
