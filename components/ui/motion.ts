import { usePreferences } from "@/context/preferences";
import { Platform } from "react-native";
import * as Haptics from "expo-haptics";
import {
  FadeInDown, FadeOut, LinearTransition, ReduceMotion, useAnimatedStyle,
  useReducedMotion, useSharedValue, withSpring,
} from "react-native-reanimated";
import { motion } from "./tokens";

export const enter = FadeInDown.duration(motion.standard).reduceMotion(ReduceMotion.System);
export const exit = FadeOut.duration(motion.quick).reduceMotion(ReduceMotion.System);
export const reflow = LinearTransition.duration(motion.standard).reduceMotion(ReduceMotion.System);

export function usePressFeedback() {
  const prefs = usePreferences();
  const reduced = useReducedMotion() || prefs?.reduceMotion || prefs?.systemReduced;
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  function press(active: boolean) {
    if (!reduced) scale.value = withSpring(active ? motion.pressScale : 1, {
      ...motion.spring, reduceMotion: ReduceMotion.System,
    });
  }
  function tick() {
    if (prefs?.haptics !== false && !reduced && Platform.OS !== "web") {
      void Haptics.selectionAsync().catch(() => undefined);
    }
  }
  return { style, press, tick };
}
