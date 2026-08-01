import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppDrawerContent } from "@components/drawer/AppDrawerContent";
import { useAppDrawer } from "@hooks/useAppDrawer";
import { theme } from "@theme/theme";

const DRAWER_WIDTH_RATIO = 0.82;

export const AppDrawer: React.FC = () => {
  const { isOpen, closeDrawer } = useAppDrawer();
  const insets = useSafeAreaInsets();
  const screenWidth = Dimensions.get("window").width;
  const drawerWidth = Math.min(screenWidth * DRAWER_WIDTH_RATIO, 360);
  const slide = useRef(new Animated.Value(-drawerWidth)).current;
  const backdrop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.timing(slide, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true
        }),
        Animated.timing(backdrop, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slide, {
          toValue: -drawerWidth,
          duration: 200,
          useNativeDriver: true
        }),
        Animated.timing(backdrop, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true
        })
      ]).start();
    }
  }, [isOpen, slide, backdrop, drawerWidth]);

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="none"
      onRequestClose={closeDrawer}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Animated.View
          style={[
            styles.backdrop,
            {
              opacity: backdrop.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 0.45]
              })
            }
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeDrawer}
            accessibilityRole="button"
            accessibilityLabel="Close menu"
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.drawer,
            {
              width: drawerWidth,
              paddingTop: insets.top,
              paddingBottom: Math.max(insets.bottom, theme.spacing(2)),
              transform: [{ translateX: slide }]
            }
          ]}
        >
          <AppDrawerContent />
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: "row"
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#000000"
  },
  drawer: {
    height: "100%",
    backgroundColor: theme.colors.surface,
    ...theme.shadow.soft
  }
});
