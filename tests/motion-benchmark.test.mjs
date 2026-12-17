import React, { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi, afterEach } from "vitest";
import { summarizeIntervals, sampleLimit } from "../dev/intervals";
import { Benchmark, BenchmarkControls } from "../dev/motion-benchmark";

const state = vi.hoisted(() => ({}));
vi.mock("react-native", () => ({ AppState: { addEventListener: (_, callback) => {
  state.background = callback;
  return { remove: () => { state.background = null; } };
} } }));
vi.mock("react-native-reanimated", () => ({
  runOnJS: fn => fn, useSharedValue: value => React.useRef({ value, modify(fn) { this.value = fn(this.value); } }).current,
  useFrameCallback: fn => React.useEffect(() => { state.frame = fn; return () => { state.frame = null; }; }, [fn]),
}));
vi.mock("@/components/ui/controls", () => ({ Button: "Button" }));
vi.mock("@/components/ui/theme", () => ({ Label: "Label" }));

it.each([6, 8, 16, 25])("uses observed cadence %i and nearest rank", dt => {
  const samples = [...Array(94).fill(dt), ...Array(5).fill(dt * 2), dt * 3];
  expect(summarizeIntervals(samples)).toEqual({ n: 100, duration: dt * 107, median: dt,
    p95: dt * 2, p99: dt * 2, max: dt * 3, long: 6, severe: 1, frequency: 100000 / (dt * 107) });
});
it("does not report invalid windows", () => expect(summarizeIntervals([NaN, -1, Infinity, 0])).toBeNull());

let tree;
afterEach(async () => {
  await act(async () => tree?.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
async function setup() {
  vi.stubGlobal("__DEV__", true);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  await act(async () => { tree = create(h(Benchmark, {}, h(BenchmarkControls, { profile: "v2" }))); });
  expect(state.frame).toBeFalsy();
  await act(async () => tree.root.findByProps({ label: "Measure 8 seconds" }).props.onPress());
  return state.frame;
}
it("bounds sampling and releases callbacks and timers", async () => {
  const frame = await setup();
  await act(async () => {
    frame({ timeSincePreviousFrame: null, timeSinceFirstFrame: 0 });
    for (let i = 1; i < 3000; i++) frame({ timeSincePreviousFrame: 1, timeSinceFirstFrame: i });
  });
  expect(tree.root.findByType("Label").props.children).toContain(sampleLimit + " intervals");
  expect(state.frame).toBeNull();
  expect(state.background).toBeNull();
});
it("discards background windows and ignores late completion", async () => {
  const frame = await setup();
  await act(async () => state.background("background"));
  await act(async () => frame({ timeSincePreviousFrame: 20, timeSinceFirstFrame: 8010 }));
  expect(tree.root.findByType("Label").props.children).toContain("Discarded");
});
it("publishes once after eight seconds", async () => {
  const frame = await setup();
  await act(async () => {
    for (let i = 1; i <= 400; i++) frame({ timeSincePreviousFrame: 20, timeSinceFirstFrame: i * 20 });
  });
  expect(tree.root.findByType("Label").props.children).toContain("400 intervals / 8000 ms");
});
