import React, { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { it, expect, vi } from "vitest";
import PreferenceRoot from "../components/preference-root";

const system = vi.hoisted(() => ({ remove: vi.fn() }));
vi.mock("react-native", () => ({ AccessibilityInfo: {
  addEventListener: (name, handler) => {
    expect(name).toBe("reduceMotionChanged");
    system.change = handler;
    return { remove: system.remove };
  },
  isReduceMotionEnabled: () => new Promise(resolve => { system.initial = resolve; }),
} }));
vi.mock("expo-status-bar", () => ({ StatusBar: "Status" }));
vi.mock("@/context/preferences", () => ({
  usePreferences: () => ({ scheme: "dark", reduceMotion: false }),
  MotionBoundary: "Boundary",
}));
vi.mock("@/components/ui/theme", () => ({ ThemeProvider: "Theme" }));
vi.mock("react-native-reanimated", () => ({}));

it("uses a safe unknown state, ignores late initial reads and releases the live motion listener", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("React", React);
  let tree;
  try {
    await act(async () => { tree = create(h(PreferenceRoot)); });
    const reduced = () => tree.root.findByType("Boundary").props.systemReduced;
    expect(reduced()).toBe(true);
    await act(async () => system.change(false));
    expect(reduced()).toBe(false);
    await act(async () => system.initial(true));
    expect(reduced()).toBe(false);
    await act(async () => system.change(true));
    expect(reduced()).toBe(true);
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
  expect(system.remove).toHaveBeenCalledOnce();
});
