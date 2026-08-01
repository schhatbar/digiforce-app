import { CommonActions, useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import type { RootStackParamList } from "@navigation/routes";
import { navigationRef } from "@navigation/navigationRef";

/**
 * Navigate to screens registered on the root stack from inside tab navigators.
 */
export function useRootStackNavigation(): NavigationProp<RootStackParamList> {
  const navigation = useNavigation();
  const parent = navigation.getParent();
  if (parent != null) {
    return parent as NavigationProp<RootStackParamList>;
  }
  return navigation as NavigationProp<RootStackParamList>;
}

export function navigateRootStack(
  navigation: NavigationProp<RootStackParamList>,
  route: keyof RootStackParamList
): void {
  if (route === "Auth" || route === "Main") {
    return;
  }
  // Prefer the container ref so tab → stack pushes always hit the root navigator
  if (navigationRef.isReady()) {
    navigationRef.navigate(route as never);
    return;
  }
  navigation.dispatch(CommonActions.navigate({ name: route }));
}
