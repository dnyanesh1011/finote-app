import { createContext } from "react";

// Performance v2 combines refined visuals with original gesture timing.
export const defaultMotionProfile = 2;
export const RestoreGestureTiming = createContext<boolean>(defaultMotionProfile === 2);
export const RefinedMotion = createContext(true);

export const refinement = {
  dialogScale: 0.965, dialogLift: 6, toastLift: 9, replacementFloor: 0.76,
  content: 165, selection: 135, press: { stiffness: 460, damping: 32, mass: 0.56, overshootClamping: true },
  release: { stiffness: 340, damping: 28, mass: 0.7, overshootClamping: true },
} as const;

// Cubic Hermite distance. Bounded starting slope and zero terminal speed.
export function settleProgress(t: number, slope: number) {
  "worklet";
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u) + Math.min(3, Math.max(0, slope)) * u * (1 - u) * (1 - u);
}

export function settleTiming(distance: number, extent: number, velocity: number, base: number) {
  "worklet";
  const span = Math.max(0, distance);
  const remaining = Math.min(1, span / Math.max(1, extent));
  const speed = Math.max(0, velocity);
  const duration = Math.min(base * Math.sqrt(remaining), speed ? 3000 * span / speed : base);
  const slope = span ? speed * duration / (1000 * span) : 0;
  return { duration, easing: (t: number) => {
    "worklet";
    return settleProgress(t, slope);
  } };
}

export function enterCurve(t: number) {
  "worklet";
  return settleProgress(t, 1.9);
}

export function exitCurve(t: number) {
  "worklet";
  return settleProgress(t, 0.45);
}
