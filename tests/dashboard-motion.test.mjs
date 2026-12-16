import { expect, it, vi } from "vitest";
import { enter, exit, reflow, usePressFeedback } from "../components/ui/motion";

const motion = vi.hoisted(() => ({
  reduced: true, spring: vi.fn(value => value), tick: vi.fn(async () => {}),
}));
vi.mock("@/context/preferences", () => ({ usePreferences: () => motion.preferences }));
vi.mock("expo-haptics", () => ({ selectionAsync: motion.tick }));
vi.mock("react-native", () => ({ Platform: { OS: "android" } }));
vi.mock("react-native-reanimated", () => {
  const transition = { duration: ms => ({ reduceMotion: mode => ({ ms, mode }) }) };
  return {
    FadeInDown: transition, FadeOut: transition, LinearTransition: transition,
    ReduceMotion: { System: "system" }, useReducedMotion: () => motion.reduced,
    useSharedValue: value => ({ value }), useAnimatedStyle: factory => factory(),
    withSpring: motion.spring,
  };
});

it("respects system motion settings for transitions, presses and selection feedback", function MotionProbe() {
  for (const transition of [enter, exit, reflow]) expect(transition.mode).toBe("system");
  const still = usePressFeedback();
  still.press(true);
  still.tick();
  expect(motion.spring).not.toHaveBeenCalled();
  expect(motion.tick).not.toHaveBeenCalled();
  motion.reduced = false;
  const normal = usePressFeedback();
  normal.press(true);
  normal.press(false);
  normal.tick();
  expect(motion.spring.mock.calls.map(([scale]) => scale)).toEqual([0.97, 1]);
  expect(motion.tick).toHaveBeenCalledOnce();
  motion.preferences = { haptics: false };
  usePressFeedback().tick();
  expect(motion.tick).toHaveBeenCalledOnce();
  motion.preferences = { haptics: true, reduceMotion: true };
  usePressFeedback().press(true);
  expect(motion.spring).toHaveBeenCalledTimes(2);
});
