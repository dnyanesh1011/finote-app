import React, { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { ReduceMotion, ReducedMotionConfig } from "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider } from "./ui/theme";
import { MotionBoundary, usePreferences } from "@/context/preferences";

export default function PreferenceRoot({ children }: React.PropsWithChildren) {
  const prefs = usePreferences()!;
  const [system, setSystem] = useState(true);
  useEffect(() => {
    let active = true;
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", value => {
      active = false;
      setSystem(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (active) setSystem(value);
    }).catch(() => undefined);
    return () => { active = false; listener.remove(); };
  }, []);
  return <ThemeProvider scheme={prefs.scheme}>
    <ReducedMotionConfig mode={system || prefs.reduceMotion ? ReduceMotion.Always : ReduceMotion.System} />
    <StatusBar style={prefs.scheme === "dark" ? "light" : "dark"} />
    <MotionBoundary systemReduced={system}>{children}</MotionBoundary>
  </ThemeProvider>;
}
