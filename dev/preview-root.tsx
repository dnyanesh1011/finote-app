import React, { useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import PreferenceRoot from "@/components/preference-root";
import { AccountVisibility, PreferencesProvider } from "@/context/preferences";

const storage = {
  getItem: (key: string) => AsyncStorage.getItem("preview." + key),
  setItem: (key: string, value: string) => AsyncStorage.setItem("preview." + key, value),
};
const requested = Number(process.env.EXPO_PUBLIC_DASHBOARD_ROWS ?? 10);
export const count = [0, 10, 100, 1000].includes(requested) ? requested : 10;

export function PreviewRoot({ children }: { children: (switchUser: () => void, uid: string) => React.ReactNode }) {
  const [uid, set] = useState("demo");
  return <SafeAreaProvider><PreferencesProvider storage={storage}>
    <PreferenceRoot><AccountVisibility key={uid} uid={uid} storage={storage}>
      {children(() => set(uid === "demo" ? "other" : "demo"), uid)}
    </AccountVisibility></PreferenceRoot>
  </PreferencesProvider></SafeAreaProvider>;
}
