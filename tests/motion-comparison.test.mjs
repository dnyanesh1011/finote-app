import React, { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FeedbackRoot } from "../components/ui/feedback";
import { FlowPlot } from "../components/flow-plot";
import { useFeedback } from "../hooks/use-feedback";
import { RestoreGestureTiming, RefinedMotion } from "../utils/motion-profile";

const state = vi.hoisted(() => ({ uid: "one", reduced: false, mounts: 0, timers: [], announces: vi.fn() }));
vi.mock("@/context/auth-context", () => ({ useAuth: () => ({ user: { uid: state.uid } }) }));
vi.mock("@/components/ui/theme", () => ({ Label: "Label", useColors: () => ({}), useLayout: () => ({ contentWidth: 340 }) }));
vi.mock("@/components/ui/controls", () => ({ Button: "Button" }));
vi.mock("@/components/ui/motion", () => ({ useMotionPolicy: () => ({
  refined: React.useContext(RefinedMotion), reduced: state.reduced,
}) }));
vi.mock("phosphor-react-native",()=>({CheckCircle:"SuccessIcon",Info:"InfoIcon"}));
vi.mock("react-native", () => ({
  AccessibilityInfo: { announceForAccessibility: state.announces }, Keyboard: { dismiss: vi.fn() },
  KeyboardAvoidingView: "Keyboard", Platform: { OS: "android" }, Modal: "Modal", View: "View",
  ScrollView: "Scroll", Pressable: "Press", StyleSheet: {}, useWindowDimensions: () => { state.layouts++; return { height: 700 }; },
}));
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "Safe", useSafeAreaInsets: () => ({ top: 32 }) }));
vi.mock("react-native-svg", () => ({ default: "svg", Line: "line", Rect: "rect", Circle: "circle", Polyline: "poly", G: "group", Text: "caption" }));
vi.mock("react-native-gesture-handler", () => ({ GestureHandlerRootView: "Root", GestureDetector: "Detector",
  Gesture: { Pan() {
    const pan = {};
    for (const method of ["enabled","maxPointers","activeOffsetY","failOffsetX","onStart","onUpdate","onEnd"]) pan[method] = () => pan;
    return pan;
  } },
}));
vi.mock("react-native-reanimated", () => ({
  default: { View: function AnimatedView(props) {
    React.useEffect(() => { state.mounts++; }, []);
    return h("Animated", props);
  } },
  FadeIn: { duration: () => "in" }, FadeOut: { duration: () => "out" },
  useSharedValue: value => React.useRef({ value }).current, useAnimatedStyle: fn => fn,
  withTiming: (to, options, done) => { state.timers.push({ to, options, done }); return to; },
  cancelAnimation: vi.fn(), runOnJS: fn => fn,
}));
let tree, api;
function Probe() { api = useFeedback(); return null; }
const app = refined => h(RefinedMotion.Provider, { value: refined }, h(FeedbackRoot, {}, h(Probe)));
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  state.uid = "one";
  state.mounts = 0;
  state.timers = [];
  state.reduced = false;
});
afterEach(async () => {
  await act(async () => tree?.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each([false,true])("counts shell mounts across five notices with candidate %s", async refined => {
  await act(async () => { tree = create(app(refined)); });
  for (let i = 0; i < 5; i++) await act(async () => api.notify("Sample " + i));
  expect(state.mounts).toBe(refined ? 1 : 5);
  expect(tree.root.findByType("Label").props.children).toBe("Sample 4");
});

it("ignores an interrupted exit callback when a new notice or owner takes over", async () => {
  await act(async () => { tree = create(app(true)); });
  await act(async () => api.notify("First"));
  await act(async () => vi.advanceTimersByTime(3400));
  const exit = state.timers.at(-1).done;
  await act(async () => api.notify("Next"));
  await act(async () => exit(true));
  expect(tree.root.findByType("Label").props.children).toBe("Next");
  state.uid = "two";
  await act(async () => tree.update(app(true)));
  expect(tree.root.findAllByType("Label")).toHaveLength(0);
});

it("locks once and commits the decision before visual retirement, even with delayed animation", async () => {
  await act(async () => { tree = create(app(true)); });
  const accept = vi.fn();
  const ask = () => api.confirm({ title: "Review", message: "Check", action: "Apply", cancel: "Keep", accept });
  await act(async () => ask());
  const press = tree.root.findByProps({ label: "Apply" }).props.onPress;
  await act(async () => { press(); press(); });
  expect(accept).toHaveBeenCalledTimes(1);
  expect(tree.root.findAllByType("Modal")).toHaveLength(1);
  const finish = state.timers.at(-1).done;
  await act(async () => finish(true));
  expect(tree.root.findAllByType("Modal")).toHaveLength(0);
  await act(async () => ask());
  await act(async () => finish(true));
  expect(tree.root.findAllByType("Modal")).toHaveLength(1);
});

it("moves only focus while preserving zero crossings and respects reduced motion", async () => {
  const points = [-50,0,100].map((net, i) => ({ key: String(i), net, label: String(i), title: String(i),
    netText: String(net), incomeMinorUnits: Math.max(0,net), expenseMinorUnits: Math.max(0,-net) }));
  const plot = selected => h(FlowPlot, { points, trend: true, locale: "en-IN", selected, select: vi.fn() });
  await act(async () => { tree = create(plot(0)); });
  const path = tree.root.findByType("poly").props.points;
  const before = state.timers.at(-1).to;
  await act(async () => tree.update(plot(2)));
  expect(state.timers.at(-1).to).toBeGreaterThan(before);
  expect(tree.root.findByType("poly").props.points).toBe(path);
  const y = path.split(" ").map(p => Number(p.split(",")[1]));
  expect(y[0]).toBeGreaterThan(y[1]);
  expect(y[1]).toBeGreaterThan(y[2]);
  state.reduced = true;
  await act(async () => tree.update(plot(1)));
  expect(tree.root.findAllByType("Animated")).toHaveLength(0);
  expect(tree.root.findByType("poly").props.points).toBe(path);
});

it("does not rerender a retiring decision for a queued notice", async () => {
  state.layouts = 0;
  await act(async () => { tree = create(app(true)); });
  await act(async () => api.confirm({ title: "Review", message: "Check", action: "Apply", cancel: "Keep",
    accept: () => api.notify("Accepted") }));
  await act(async () => tree.root.findByProps({ label: "Apply" }).props.onPress());
  expect(state.layouts).toBe(1);
  await act(async () => state.timers.at(-1).done(true));
  expect(tree.root.findByType("Label").props.children).toBe("Accepted");
});

it("keeps v2 replacements visible on the existing shell", async () => {
  await act(async () => { tree = create(h(RestoreGestureTiming.Provider, { value: true }, app(true))); });
  for (let i = 0; i < 5; i++) await act(async () => api.notify("Replacement " + i));
  expect(state.mounts).toBe(1);
  expect(state.timers.every(animation => animation.to === 1)).toBe(true);
});

vi.mock("expo-linear-gradient",()=>({LinearGradient:()=>null}));
