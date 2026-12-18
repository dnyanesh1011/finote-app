import { DeviceSecurity } from "@/components/device-security";
import { FeedbackRoot } from "@/components/ui/feedback";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { NavigationLayer, RevealProvider } from "@/components/navigation-layer";
import { localTools } from "@/config/runtime";
import { useMotionPolicy } from "@/components/ui/motion";
import React from "react";
import { Stack } from "expo-router";
import { navigationMotion } from "@/components/ui/tokens";
import { Platform, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { WalletProvider } from "@/context/wallet-feed";
import { PreferencesProvider, AccountVisibility } from "@/context/preferences";
import PreferenceRoot from "@/components/preference-root";
import { useColors } from "@/components/ui/theme";
import "./global.css";

const lab = localTools();
const Comparison = lab?.Comparison ?? React.Fragment;
const Security = lab?.LabSecurity ?? DeviceSecurity;
const Shell = lab?.Shell ?? React.Fragment;
const storage = lab?.storage ?? AsyncStorage;

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return <GestureHandlerRootView style={{ flex: 1 }}><PreferencesProvider storage={storage}>
    <PreferenceRoot>
      <AuthProvider><Security storage={storage}><Comparison><FeedbackRoot><Shell><Routes /></Shell></FeedbackRoot></Comparison></Security></AuthProvider>
    </PreferenceRoot>
  </PreferencesProvider></GestureHandlerRootView>;
}

function Routes() {
  const { reduced } = useMotionPolicy();
  const uid = useAuth().user?.uid;
  const c = useColors();
  return <AccountVisibility uid={uid} storage={storage}>
    <WalletProvider>
      <View style={{ flex: 1, backgroundColor: c.canvas }} onLayout={() => SplashScreen.hide()}>
        <RevealProvider>
          <Stack key={uid ?? "guest"} screenLayout={({ children }) => <NavigationLayer>{children}</NavigationLayer>}
            screenOptions={({ route }) => {
              const modal = route.name.startsWith("(modals)/");
              const custom = modal && Platform.OS === "android";
              return {
                headerShown: false,
                presentation: custom ? "transparentModal" : modal ? "modal" : "card",
                animation: reduced || custom ? "none" : modal ? "default" : navigationMotion.auth,
                animationDuration: navigationMotion.nativeModal,
                contentStyle: { backgroundColor: custom ? "transparent" : c.canvas },
              };
            }} />
        </RevealProvider>
      </View>
    </WalletProvider>
  </AccountVisibility>;
}
