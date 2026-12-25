
// import React, { useEffect, useState } from "react";

// import {
//   View,
//   StyleSheet,
//   ActivityIndicator,
// } from "react-native";

// import {
//   Stack,
//   usePathname,
// } from "expo-router";

// import { Provider, useDispatch, useSelector } from "react-redux";

// import {
//   SafeAreaProvider,
// } from "react-native-safe-area-context";

// import { store } from "../src/store/store";

// import MainNavigation from "../src/components/MainNavigation";

// import RouteGuard from "../src/components/RouteGuard";

// import {
//   restoreAuth,
//   fetchMe,
// } from "../src/features/auth/authSlice";


// function AppInitializer() {
//   const dispatch = useDispatch<any>();
//   const pathname = usePathname();

//   const {
//     token,
//     isAuthenticated,
//     loading,
//   } = useSelector(
//     (state: any) => state.auth
//   );

//   const [initialized, setInitialized] = useState(false);

//   useEffect(() => {
//     let mounted = true;

//     const initializeAuth = async () => {
//       try {
//         console.log("AUTH: Restoring saved session...");

//         const result = await dispatch(restoreAuth());

//         if (!restoreAuth.fulfilled.match(result)) {
//           console.log("AUTH: No saved session");

//           if (mounted) {
//             setInitialized(true);
//           }

//           return;
//         }

//         console.log("AUTH: Saved session restored");

//         const meResult = await dispatch(fetchMe());

//         if (fetchMe.fulfilled.match(meResult)) {
//           console.log("AUTH: Fresh user data loaded");

//           console.log(
//             "AUTH: Subscription:",
//             meResult.payload?.user?.subscription
//           );
//         } else {
//           console.log(
//             "AUTH: Could not refresh user from server"
//           );
//         }
//       } catch (error) {
//         console.error(
//           "AUTH INITIALIZATION ERROR:",
//           error
//         );
//       } finally {
//         if (mounted) {
//           setInitialized(true);
//         }
//       }
//     };

//     initializeAuth();

//     return () => {
//       mounted = false;
//     };
//   }, [dispatch]);

//   const hideNavigation =
//     pathname === "/" ||
//     pathname.startsWith("/auth") ||
//     pathname.startsWith("/superadmin") ||
//     pathname === "/subscription-expired";

//   if (!initialized) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" />
//       </View>
//     );
//   }

//   return (
//     <View style={styles.container}>

//       <RouteGuard />

//       <View style={styles.content}>
//         <Stack
//           screenOptions={{
//             headerShown: false,
//             animation: "fade",
//           }}
//         />
//       </View>

//       {!hideNavigation && <MainNavigation />}

//     </View>
//   );
// }


// export default function RootLayout() {
//   return (
//     <SafeAreaProvider>
//       <Provider store={store}>
//         <AppInitializer />
//       </Provider>
//     </SafeAreaProvider>
//   );
// }


// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: "#FAF7F8",
//   },

//   content: {
//     flex: 1,
//   },

//   loadingContainer: {
//     flex: 1,
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: "#FAF7F8",
//   },
// });



import React, { useEffect, useState } from "react";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";

import { Stack, usePathname } from "expo-router";
import { Provider, useDispatch } from "react-redux";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { store } from "../src/store/store";
import MainNavigation from "../src/components/MainNavigation";
import RouteGuard from "../src/components/RouteGuard";
import WebNavigation from "../src/components/WebNavigation";

import {
  restoreAuth,
  fetchMe,
} from "../src/features/auth/authSlice";

function AppInitializer() {
  const dispatch = useDispatch<any>();
  const pathname = usePathname();

  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        console.log("AUTH: Restoring saved session...");

        const result = await dispatch(restoreAuth());

        if (!restoreAuth.fulfilled.match(result)) {
          console.log("AUTH: No saved session");
          return;
        }

        console.log("AUTH: Saved session restored");

        const meResult = await dispatch(fetchMe());

        if (fetchMe.fulfilled.match(meResult)) {
          console.log("AUTH: Fresh user data loaded");
          console.log(
            "AUTH: Subscription:",
            meResult.payload?.user?.subscription
          );
        } else {
          console.log("AUTH: Could not refresh user");
        }
      } catch (error) {
        console.error("AUTH INITIALIZATION ERROR:", error);
      } finally {
        if (mounted) {
          setInitialized(true);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, [dispatch]);

  const isWeb = Platform.OS === "web";

  const hideNavigation =
    pathname === "/" ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/superadmin") ||
    pathname === "/subscription-expired" ||
    pathname === "/subscription-payment" ||
    pathname === "/superadmin-payments";

  if (!initialized) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#76253A"
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <RouteGuard />

      {/* Website top navigation */}
      {!hideNavigation && isWeb && <WebNavigation />}

      {/* All application screens */}
      <View style={styles.content}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: isWeb ? "none" : "fade",
          }}
        />
      </View>

      {/* Existing Android navigation */}
      {!hideNavigation && !isWeb && <MainNavigation />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <AppInitializer />
      </Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    backgroundColor: "#FAF7F8",
    ...(Platform.OS === "web"
      ? {
          minHeight: "100vh" as any,
        }
      : {}),
  },

  content: {
    flex: 1,
    width: "100%",
    minWidth: 0,
  },

  loadingContainer: {
    flex: 1,
    minHeight: 300,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FAF7F8",
  },
});
