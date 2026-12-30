
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";

import { router, usePathname } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const navigationItems = [
  {
    label: "Home",
    icon: "home-outline" as const,
    route: "/home",
  },
  {
    label: "Clients",
    icon: "people-outline" as const,
    route: "/clients",
  },
  {
    label: "Billing",
    icon: "receipt-outline" as const,
    route: "/billing",
  },
  {
    label: "Services",
    icon: "sparkles-outline" as const,
    route: "/services",
  },
  {
    label: "More",
    icon: "grid-outline" as const,
    route: "/more",
  },
];

export default function WebNavigation() {
  const pathname = usePathname();
  const { width } = useWindowDimensions();

  const [menuOpen, setMenuOpen] = useState(false);

  const isMobile = width < 768;

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isActive = (route: string) => {
    return (
      pathname === route ||
      pathname.startsWith(`${route}/`)
    );
  };

  const navigate = (route: string) => {
    setMenuOpen(false);

    if (pathname !== route) {
      router.push(route as any);
    }
  };

  return (
    <View style={styles.header}>
      <View
        style={[
          styles.container,
          {
            paddingHorizontal: width < 480 ? 16 : width < 768 ? 22 : 36,
          },
        ]}
      >
        {/* LOGO */}

        <Pressable
          style={styles.logoContainer}
          onPress={() => navigate("/home")}
        >
          <View style={styles.logoIcon}>
            <Ionicons
              name="flower-outline"
              size={26}
              color="#FFFFFF"
            />
          </View>

          <View>
            <Text style={styles.logoText}>SALON365</Text>
            <Text style={styles.logoSubtitle}>
              SALON MANAGEMENT
            </Text>
          </View>
        </Pressable>

        {/* DESKTOP NAVIGATION */}

        {!isMobile && (
          <View style={styles.desktopNavigation}>
            {navigationItems.map((item) => {
              const active = isActive(item.route);

              return (
                <Pressable
                  key={item.route}
                  onPress={() => navigate(item.route)}
                  style={[
                    styles.navItem,
                    active && styles.activeNavItem,
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={19}
                    color={active ? "#76253A" : "#76666B"}
                  />

                  <Text
                    style={[
                      styles.navText,
                      active && styles.activeNavText,
                    ]}
                  >
                    {item.label}
                  </Text>

                  {active && (
                    <View style={styles.activeIndicator} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        {/* RIGHT SIDE */}

        <View style={styles.rightSection}>
          {!isMobile && (
            <Pressable
              style={styles.profileButton}
              onPress={() => router.push("/profile")}
            >
              <Ionicons
                name="person-outline"
                size={20}
                color="#76253A"
              />
              <Text style={styles.profileText}>
                My Profile
              </Text>
            </Pressable>
          )}

          {isMobile && (
            <Pressable
              style={styles.menuButton}
              onPress={() => setMenuOpen((previous) => !previous)}
              accessibilityRole="button"
              accessibilityLabel={
                menuOpen ? "Close navigation" : "Open navigation"
              }
            >
              <Ionicons
                name={menuOpen ? "close" : "menu"}
                size={29}
                color="#76253A"
              />
            </Pressable>
          )}
        </View>
      </View>

      {/* MOBILE MENU */}

      {isMobile && menuOpen && (
        <View style={styles.mobileMenu}>
          {navigationItems.map((item) => {
            const active = isActive(item.route);

            return (
              <Pressable
                key={item.route}
                onPress={() => navigate(item.route)}
                style={[
                  styles.mobileNavItem,
                  active && styles.mobileActiveItem,
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={21}
                  color={active ? "#76253A" : "#76666B"}
                />

                <Text
                  style={[
                    styles.mobileNavText,
                    active && styles.activeNavText,
                  ]}
                >
                  {item.label}
                </Text>

                {active && (
                  <Ionicons
                    name="chevron-forward"
                    size={19}
                    color="#76253A"
                  />
                )}
              </Pressable>
            );
          })}

          <Pressable
            style={styles.mobileNavItem}
            onPress={() => navigate("/profile")}
          >
            <Ionicons
              name="person-outline"
              size={21}
              color="#76666B"
            />
            <Text style={styles.mobileNavText}>
              My Profile
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F0E5E8",
    zIndex: 1000,
    elevation: 5,
    position: "sticky" as any,
    top: 0,
  },

  container: {
    width: "100%",
    maxWidth: 1500,
    minHeight: 76,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },

  logoIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: "#76253A",
    alignItems: "center",
    justifyContent: "center",
  },

  logoText: {
    color: "#76253A",
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: 2,
  },

  logoSubtitle: {
    color: "#9A858C",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginTop: 2,
  },

  desktopNavigation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  navItem: {
    minHeight: 44,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 10,
    position: "relative",
  },

  activeNavItem: {
    backgroundColor: "#F9F0F2",
  },

  navText: {
    fontSize: 14,
    color: "#76666B",
    fontWeight: "600",
  },

  activeNavText: {
    color: "#76253A",
    fontWeight: "800",
  },

  activeIndicator: {
    position: "absolute",
    bottom: 0,
    left: 13,
    right: 13,
    height: 3,
    backgroundColor: "#76253A",
    borderRadius: 5,
  },

  rightSection: {
    flexDirection: "row",
    alignItems: "center",
  },

  profileButton: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: "#F9F0F2",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  profileText: {
    color: "#76253A",
    fontSize: 13,
    fontWeight: "700",
  },

  menuButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  mobileMenu: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#F5EDEF",
  },

  mobileNavItem: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 14,
    borderRadius: 11,
  },

  mobileActiveItem: {
    backgroundColor: "#F9F0F2",
  },

  mobileNavText: {
    flex: 1,
    fontSize: 15,
    color: "#76666B",
    fontWeight: "600",
  },
});
