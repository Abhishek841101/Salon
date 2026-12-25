
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
} from "react-native";

import {
  router,
  usePathname,
} from "expo-router";

import { Ionicons } from "@expo/vector-icons";

import {
  useSafeAreaInsets,
} from "react-native-safe-area-context";

type NavItem = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
};

const navigationItems: NavItem[] = [
  {
    label: "Home",
    icon: "home-outline",
    route: "/home",
  },
  {
    label: "Clients",
    icon: "people-outline",
    route: "/clients",
  },
  {
    label: "Billing",
    icon: "receipt-outline",
    route: "/billing",
  },
  {
    label: "Services",
    icon: "sparkles-outline",
    route: "/services",
  },
  {
    label: "More",
    icon: "menu-outline",
    route: "/more",
  },
];

type NavigationContextType = {
  showNavigation: () => void;
  hideNavigation: () => void;
  handleScroll: (offsetY: number) => void;
};

const NavigationContext =
  createContext<NavigationContextType | null>(null);

export function useMainNavigation() {
  const context = useContext(NavigationContext);

  if (!context) {
    throw new Error(
      "useMainNavigation must be used inside MainNavigation"
    );
  }

  return context;
}

export default function MainNavigation() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const bottomInset = insets.bottom;

  const translateY = useRef(
    new Animated.Value(0)
  ).current;

  const opacity = useRef(
    new Animated.Value(1)
  ).current;

  const [visible, setVisible] = useState(true);

  const lastOffset = useRef(0);

  const scrollTimer = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  // ========================================
  // TAB ANIMATION VALUES
  // ========================================

  const tabAnimations = useRef(
    navigationItems.map(
      (_, index) =>
        new Animated.Value(
          getInitialActiveIndex(pathname) === index ? 1 : 0
        )
    )
  ).current;

  function getInitialActiveIndex(path: string) {
    const index = navigationItems.findIndex((item) => {
      if (item.route === "/home") {
        return (
          path === "/home" ||
          path.startsWith("/home/")
        );
      }

      return (
        path === item.route ||
        path.startsWith(`${item.route}/`)
      );
    });

    return index === -1 ? 0 : index;
  }

  // ========================================
  // CURRENT TAB
  // ========================================

  const getCurrentIndex = () => {
    return getInitialActiveIndex(pathname);
  };

  // ========================================
  // ANIMATE SELECTED TAB
  // ========================================

  useEffect(() => {
    const activeIndex = getCurrentIndex();

    const animations = tabAnimations.map(
      (animation, index) =>
        Animated.spring(animation, {
          toValue: index === activeIndex ? 1 : 0,
          useNativeDriver: true,
          damping: 12,
          stiffness: 180,
          mass: 0.7,
        })
    );

    Animated.parallel(animations).start();
  }, [pathname]);

  // ========================================
  // SHOW NAVIGATION
  // ========================================

  const showNavigation = () => {
    if (visible) return;

    setVisible(true);

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 18,
        stiffness: 180,
        mass: 0.7,
      }),

      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // ========================================
  // HIDE NAVIGATION
  // ========================================

  const hideNavigation = () => {
    if (!visible) return;

    setVisible(false);

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 120 + bottomInset,
        useNativeDriver: true,
        damping: 18,
        stiffness: 180,
        mass: 0.7,
      }),

      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // ========================================
  // NAVIGATION
  // ========================================

  const navigateToIndex = (index: number) => {
    if (
      index < 0 ||
      index >= navigationItems.length
    ) {
      return;
    }

    const route = navigationItems[index].route;

    if (pathname === route) return;

    showNavigation();

    router.push(route as any);
  };

  const navigateNext = () => {
    const currentIndex = getCurrentIndex();
    navigateToIndex(currentIndex + 1);
  };

  const navigatePrevious = () => {
    const currentIndex = getCurrentIndex();
    navigateToIndex(currentIndex - 1);
  };

  // ========================================
  // SWIPE NAVIGATION
  // ========================================

  const panResponder = useRef(
    require("react-native").PanResponder.create({
      onMoveShouldSetPanResponder: (
        _: any,
        gestureState: any
      ) => {
        const { dx, dy } = gestureState;

        return (
          Math.abs(dx) > 20 &&
          Math.abs(dx) > Math.abs(dy) * 1.4
        );
      },

      onPanResponderRelease: (
        _: any,
        gestureState: any
      ) => {
        const { dx, vx } = gestureState;

        const SWIPE_DISTANCE = 70;
        const SWIPE_VELOCITY = 0.35;

        if (
          dx < -SWIPE_DISTANCE ||
          vx < -SWIPE_VELOCITY
        ) {
          navigateNext();
          return;
        }

        if (
          dx > SWIPE_DISTANCE ||
          vx > SWIPE_VELOCITY
        ) {
          navigatePrevious();
        }
      },
    })
  ).current;

  // ========================================
  // SCROLL HANDLING
  // ========================================

  const handleScroll = (offsetY: number) => {
    const currentOffset = Math.max(offsetY, 0);

    const difference =
      currentOffset - lastOffset.current;

    if (currentOffset <= 10) {
      showNavigation();
      lastOffset.current = currentOffset;
      return;
    }

    if (Math.abs(difference) < 8) {
      return;
    }

    if (difference > 0) {
      hideNavigation();
    } else {
      showNavigation();
    }

    lastOffset.current = currentOffset;

    if (scrollTimer.current) {
      clearTimeout(scrollTimer.current);
    }

    scrollTimer.current = setTimeout(() => {
      scrollTimer.current = null;
    }, 100);
  };

  // ========================================
  // ROUTE CHANGE
  // ========================================

  useEffect(() => {
    setVisible(true);

    translateY.setValue(0);
    opacity.setValue(1);

    lastOffset.current = 0;

    return () => {
      if (scrollTimer.current) {
        clearTimeout(scrollTimer.current);
      }
    };
  }, [pathname]);

  // ========================================
  // ACTIVE TAB
  // ========================================

  const isActive = (route: string) => {
    if (route === "/home") {
      return (
        pathname === "/home" ||
        pathname.startsWith("/home/")
      );
    }

    return (
      pathname === route ||
      pathname.startsWith(`${route}/`)
    );
  };

  // ========================================
  // BUTTON NAVIGATION
  // ========================================

  const handleNavigation = (route: string) => {
    showNavigation();

    if (pathname === route) return;

    router.push(route as any);
  };

  const contextValue: NavigationContextType = {
    showNavigation,
    hideNavigation,
    handleScroll,
  };

  // ========================================
  // UI
  // ========================================

  return (
    <NavigationContext.Provider
      value={contextValue}
    >
      <Animated.View
        {...panResponder.panHandlers}
        pointerEvents={visible ? "auto" : "none"}
        style={[
          styles.wrapper,
          {
            bottom: bottomInset + 10,
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.navigation}>
          {navigationItems.map((item, index) => {
            const active = isActive(item.route);
            const animation = tabAnimations[index];

            const scale = animation.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.08],
            });

            const iconScale = animation.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.16],
            });

            const activeIconBackground = animation.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 1],
            });

            const iconBackgroundStyle = {
              opacity: activeIconBackground,
              transform: [{ scale: iconScale }],
            };

            const labelScale = animation.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.12],
            });

            const labelColor = animation.interpolate({
              inputRange: [0, 1],
              outputRange: ["#9A8C91", "#76253A"],
            });

            return (
              <Pressable
                key={item.route}
                style={({ pressed }) => [
                  styles.item,
                  pressed && styles.pressedItem,
                ]}
                onPress={() =>
                  handleNavigation(item.route)
                }
                android_ripple={{
                  color: "#F4E4E8",
                }}
              >
                <Animated.View
                  style={[
                    styles.itemInner,
                    { transform: [{ scale }] },
                  ]}
                >
                  <View style={styles.iconWrapper}>
                    <Animated.View
                      style={[
                        styles.activeIconBackground,
                        iconBackgroundStyle,
                      ]}
                    />

                    <Animated.View
                      style={{
                        transform: [{ scale: iconScale }],
                      }}
                    >
                      <Ionicons
                        name={item.icon}
                        size={active ? 25 : 20}
                        color={
                          active
                            ? "#FFFFFF"
                            : "#8E7D83"
                        }
                      />
                    </Animated.View>
                  </View>

                  <Animated.Text
                    style={[
                      styles.label,
                      {
                        color: labelColor,
                        transform: [{ scale: labelScale }],
                      },
                      active && styles.activeLabel,
                    ]}
                  >
                    {item.label}
                  </Animated.Text>
                </Animated.View>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </NavigationContext.Provider>
  );
}

// ========================================
// RESPONSIVE STYLES
// ========================================

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 14,
    right: 14,
    zIndex: 9999,
    elevation: 9999,
  },

  navigation: {
    width: "100%",
    height: 76,
    borderRadius: 26,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: "#F1E4E7",
    shadowColor: "#3A1822",
    shadowOffset: {
      width: 0,
      height: 7,
    },
    shadowOpacity: 0.13,
    shadowRadius: 18,
    elevation: 12,
  },

  item: {
    flex: 1,
    height: 70,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    overflow: "visible",
  },

  itemInner: {
    alignItems: "center",
    justifyContent: "center",
  },

  pressedItem: {
    opacity: 0.7,
  },

  iconWrapper: {
    width: 42,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
  },

  activeIconBackground: {
    position: "absolute",
    width: 42,
    height: 36,
    borderRadius: 13,
    backgroundColor: "#76253A",
    shadowColor: "#76253A",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 4,
  },

  label: {
    marginTop: 4,
    fontSize: 9,
    fontWeight: "600",
    color: "#9A8C91",
    includeFontPadding: false,
  },

  activeLabel: {
    fontSize: 12,
    fontWeight: "800",
  },
});
