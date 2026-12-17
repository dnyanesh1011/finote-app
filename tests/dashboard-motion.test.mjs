import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { motion as tokens } from "../components/ui/tokens";
import { expect, it, vi } from "vitest";
import { enter, exit, reflow, usePressFeedback } from "../components/ui/motion";

const motion = vi.hoisted(() => ({
  reduced: true, spring: vi.fn(value => value), tick: vi.fn(async () => {}),
}));
vi.mock("@/context/preferences", () => ({ usePreferences: () => motion.preferences }));
vi.mock("expo-haptics", () => ({ selectionAsync: motion.tick }));
vi.mock("react-native", () => ({ Platform: { OS: "android" } }));
vi.mock("react-native-reanimated", () => {
  const transition = { duration: ms => ({ easing() { return this; }, reduceMotion: mode => ({ ms, mode }) }) };
  return {
    Easing: { bezier: vi.fn() }, FadeIn: transition, FadeInDown: transition, FadeOut: transition, LinearTransition: transition,
    ReduceMotion: { System: "system" }, useReducedMotion: () => motion.reduced,
    useSharedValue: value => motion.scale ??= { value }, useAnimatedStyle: factory => factory(),
    withSpring: motion.spring,
  };
});

let feedback;
function Probe({ blocked }) {
  feedback = usePressFeedback(blocked);
  return null;
}
async function mount(run) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let tree;
  try {
    await act(async () => { tree = create(h(Probe)); });
    await run(async blocked => {
      await act(async () => tree.update(h(Probe, { blocked })));
      return feedback;
    });
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
}

it("respects system motion settings for transitions, presses and selection feedback", () => mount(async render => {
  for (const transition of [enter, exit, reflow]) expect(transition.mode).toBe("system");
  const still = await render();
  still.press(true);
  still.tick();
  expect(motion.spring).not.toHaveBeenCalled();
  expect(motion.tick).not.toHaveBeenCalled();
  motion.reduced = false;
  const normal = await render();
  normal.press(true);
  normal.press(false);
  normal.tick();
  expect(motion.spring.mock.calls.map(([scale]) => scale)).toEqual([0.97, 1]);
  expect(motion.tick).toHaveBeenCalledOnce();
  motion.preferences = { haptics: false };
  (await render()).tick();
  expect(motion.tick).toHaveBeenCalledOnce();
  motion.preferences = { haptics: true, reduceMotion: true };
  (await render()).press(true);
  expect(motion.spring).toHaveBeenCalledTimes(2);
}));

it("resets a held press on disable and honors live accessibility changes", () => mount(async render => {
  motion.reduced = false;
  motion.preferences = { haptics: true, systemReduced: false };
  (await render()).press(true);
  expect(motion.scale.value).toBe(tokens.pressScale);
  await render(true);
  expect(motion.scale.value).toBe(1);
  (await render(false)).press(true);
  motion.preferences.systemReduced = true;
  await render();
  expect(motion.scale.value).toBe(1);
  motion.preferences = { systemReduced: false, reduceMotion: true, haptics: true };
  motion.tick.mockClear();
  (await render()).tick();
  expect(motion.tick).toHaveBeenCalledOnce();
  expect(enter.ms).toBe(tokens.standard);
  expect(reflow.ms).toBe(tokens.layout);
  expect(exit.ms).toBe(tokens.quick);
}));
