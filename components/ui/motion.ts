import { RefinedMotion, refinement } from "@/utils/motion-profile";
import { useContext, useEffect } from "react";
import { usePreferences } from "@/context/preferences";
import { Platform } from "react-native";
import * as Haptics from "expo-haptics";
import {
  Easing, FadeIn, FadeInDown, FadeOut, LinearTransition, ReduceMotion, useAnimatedStyle,
  useReducedMotion, useSharedValue, withSpring,
} from "react-native-reanimated";
import { motion } from "./tokens";

const ease = Easing.bezier(...motion.easing);
export const tabEnter = FadeIn.duration(motion.tab).easing(ease).reduceMotion(ReduceMotion.System);
const content = FadeIn.duration(refinement.content).easing(ease).reduceMotion(ReduceMotion.System);
const indicator = FadeIn.duration(refinement.selection).easing(ease).reduceMotion(ReduceMotion.System);
export const enter = FadeInDown.duration(motion.standard).reduceMotion(ReduceMotion.System);
export const exit = FadeOut.duration(motion.quick).reduceMotion(ReduceMotion.System);
export const reflow = LinearTransition.duration(motion.layout).easing(ease).reduceMotion(ReduceMotion.System);

export function useMotionPolicy() {
  const refined = useContext(RefinedMotion);
  const prefs = usePreferences();
  const initial = useReducedMotion();
  const system = prefs?.systemReduced ?? initial;
  const reduced = system || prefs?.reduceMotion;
  return { refined, content: refined && !reduced ? content : undefined,
    indicator: refined && !reduced ? indicator : undefined, reduced: !!reduced, haptics: prefs?.haptics !== false && !system && Platform.OS !== "web" };
}

export function useSelection() {
  return selection(useMotionPolicy().haptics);
}

function selection(haptics: boolean) {
  return () => {
    if (haptics) void Haptics.selectionAsync().catch(() => undefined);
  };
}

const spring = { ...motion.spring, reduceMotion: ReduceMotion.System };
export function usePressFeedback(blocked = false) {
  const { reduced, haptics, refined } = useMotionPolicy();
  const tick = selection(haptics && !blocked);
  const scale = useSharedValue(1);
  useEffect(() => {
    if (blocked || reduced) scale.value = 1;
  }, [scale, blocked, reduced]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  function press(active: boolean) {
    scale.value = reduced || blocked ? 1 : withSpring(active ? motion.pressScale : 1,
      refined ? { ...(active ? refinement.press : refinement.release), reduceMotion: ReduceMotion.System } : spring);
  }
  return { style, press, tick };
}
