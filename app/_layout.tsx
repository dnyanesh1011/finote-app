import { localTools } from "@/config/runtime";
import { useMotionPolicy } from "@/components/ui/motion";
import { motion } from "@/components/ui/tokens";
import React from "react";
import { Stack } from "expo-router";
import { View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { WalletProvider } from "@/context/wallet-feed";
import { PreferencesProvider, AccountVisibility } from "@/context/preferences";
import PreferenceRoot from "@/components/preference-root";
import { useColors } from "@/components/ui/theme";
import "./global.css";

const lab = localTools();
const Shell = lab?.Shell ?? React.Fragment;
const storage = lab?.storage ?? AsyncStorage;

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return <PreferencesProvider storage={storage}>
    <PreferenceRoot>
      <AuthProvider><Shell><Routes /></Shell></AuthProvider>
    </PreferenceRoot>
  </PreferencesProvider>;
}

function Routes() {
  const { reduced } = useMotionPolicy();
  const uid = useAuth().user?.uid;
  const c = useColors();
  return <AccountVisibility uid={uid} storage={storage}>
    <WalletProvider>
      <View style={{ flex: 1, backgroundColor: c.canvas }} onLayout={() => SplashScreen.hide()}>
        <Stack screenOptions={{ headerShown: false,
          animation: reduced ? "none" : "default", animationDuration: motion.modal, contentStyle: { backgroundColor: c.canvas } }}>
          <Stack.Screen name="(modals)/update-profile-modal" options={{ presentation: "modal" }} />
          <Stack.Screen name="(modals)/change-password-modal" options={{ presentation: "modal" }} />
          <Stack.Screen name="(modals)/setting-modal" options={{ presentation: "modal" }} />
          <Stack.Screen name="(modals)/search-modal" options={{ presentation: "modal" }} />
          <Stack.Screen name="(modals)/transaction-modal" options={{ presentation: "modal" }} />
          <Stack.Screen name="(modals)/wallet-modal" options={{ presentation: "modal" }} />
          <Stack.Screen name="(modals)/profile-modal" options={{ presentation: "modal" }} />
          <Stack.Screen name="(modals)/exchange-rate-modal" options={{ presentation: "modal" }} />
          <Stack.Screen name="(modals)/tools" options={{ presentation: "modal" }} />
        </Stack>
      </View>
    </WalletProvider>
  </AccountVisibility>;
}
