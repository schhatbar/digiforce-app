import { CommonActions, useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import type { RootStackParamList } from "@navigation/routes";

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
  navigation.dispatch(CommonActions.navigate(route));
}
