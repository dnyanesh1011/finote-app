import { Covered } from "../context/device-lock";
import { RestoreGestureTiming } from "../utils/motion-profile";
import React, { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FeedbackRoot } from "../components/ui/feedback";
import { InlineNotice } from "../components/ui/notice";
import { BottomSheet } from "../components/ui/surfaces";
import { useFeedback } from "../hooks/use-feedback";

const env = vi.hoisted(() => ({ uid: "a", reduced: false, announce: vi.fn(), focus: vi.fn(), pan: {} }));
vi.mock("@/context/auth-context", () => ({ useAuth: () => ({ user: { uid: env.uid } }) }));
vi.mock("@/components/ui/theme", () => ({ Label: "Label", useColors: () => ({}) }));
vi.mock("@/components/ui/controls", () => ({ Button: "Button" }));
vi.mock("@/components/ui/motion", () => ({ useMotionPolicy: () => ({ reduced: env.reduced }) }));
vi.mock("phosphor-react-native",()=>({CheckCircle:"SuccessIcon",Info:"InfoIcon"}));
vi.mock("react-native", () => ({
  AccessibilityInfo: { announceForAccessibility: env.announce, setAccessibilityFocus: env.focus },
  Keyboard: { dismiss: vi.fn() }, KeyboardAvoidingView: "Keyboard", Platform: { OS: "android" },
  Modal: "Modal", View: "View", ScrollView: "Scroll", Pressable: "Press", StyleSheet: {},
  useWindowDimensions: () => ({ height: 700 }), findNodeHandle: () => 1,
}));
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "Safe", useSafeAreaInsets: () => ({ top: 32 }) }));
vi.mock("react-native-reanimated", () => ({
  default: { View: "Animated" }, FadeIn: { duration: () => "in" }, FadeOut: { duration: () => "out" },
  Easing: { out: () => "ease" }, useSharedValue: value => React.useRef({ value }).current,
  withTiming: (value, config, finish) => { env.duration = config.duration; finish?.(true); return value; }, cancelAnimation: vi.fn(),
  withSpring: value => value, runOnJS: fn => fn, useAnimatedStyle: fn => fn,
}));
vi.mock("react-native-gesture-handler", () => ({
  GestureHandlerRootView: "Root", GestureDetector: "Detector",
  Gesture: { Pan() {
    const pan = {};
    for (const name of ["enabled","maxPointers","activeOffsetY","failOffsetX","onStart","onUpdate","onEnd"])
      pan[name] = v => { env.pan[name] = v; return pan; };
    return pan;
  } },
}));

let api, tree;
function Probe() { api = useFeedback(); return h("Draft", { value: "0.29" }); }
const app = () => h(FeedbackRoot, {}, h(Probe));
const ask = () => ({ title: "Delete?", message: "Review", action: "Delete", cancel: "Keep",
  destructive: true, accept: vi.fn(), reject: vi.fn() });

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  env.uid = "a";
  env.reduced = false;
  vi.clearAllMocks();
  await act(async () => { tree = create(app()); });
});
afterEach(async () => {
  await act(async () => tree.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each(["back","backdrop","cancel","accept"])("handles %s once and leaves draft state intact", async method => {
  const decision = ask();
  await act(async () => api.confirm(decision));
  const modal = tree.root.findByType("Modal");
  modal.props.onShow();
  expect(env.focus).toHaveBeenCalled();
  expect(tree.root.findByProps({ accessibilityRole: "header" }).props.accessibilityLabel).toBe("Delete?");
  const [safe, destructive] = tree.root.findAllByType("Button");
  expect(safe.props.label).toBe("Keep");
  const action = { back: modal.props.onRequestClose, backdrop: tree.root.findByType("Press").props.onPress,
    cancel: safe.props.onPress, accept: destructive.props.onPress }[method];
  await act(async () => { action(); destructive.props.onPress(); });
  expect(decision.accept).toHaveBeenCalledTimes(method === "accept" ? 1 : 0);
  expect(decision.reject).toHaveBeenCalledTimes(method === "accept" ? 0 : 1);
  expect(tree.root.findByType("Draft").props.value).toBe("0.29");
});

it("expires a nonblocking notice and ignores duplicate announcements and stale accounts", async () => {
  const old = api;
  await act(async () => { api.notify("Saved"); api.notify("Saved"); });
  expect(env.announce).toHaveBeenCalledExactlyOnceWith("Saved");
  expect(tree.root.findByType("Animated").props.pointerEvents).toBe("none");
  await act(async () => vi.advanceTimersByTime(4000));
  expect(tree.root.findAllByType("Animated")).toHaveLength(0);
  const decision = ask();
  await act(async () => api.confirm(decision));
  const accept = tree.root.findByProps({ label: "Delete" }).props.onPress;
  env.uid = "b";
  await act(async () => tree.update(app()));
  await act(async () => { accept(); old.notify("Late"); });
  expect(decision.accept).not.toHaveBeenCalled();
  expect(env.announce).toHaveBeenCalledTimes(1);
  expect(tree.root.findAllByType("Modal")).toHaveLength(0);
});

it("uses a handle outside scrolling content and cancels horizontal drift", async () => {
  const onClose = vi.fn();
  await act(async () => tree.update(h(FeedbackRoot, {}, h(BottomSheet, { visible: true, title: "Wallet", onClose }, "Body"))));
  const modal = tree.root.findByType("Modal");
  modal.props.onShow();
  expect(env.pan.failOffsetX).toEqual([-12, 12]);
  expect(tree.root.findByType("Scroll").findAllByType("Detector")).toHaveLength(0);
  env.pan.onStart();
  env.pan.onUpdate({ translationY: 310 });
  env.pan.onEnd({ translationY: 310, velocityY: 400 }, false);
  expect(onClose).not.toHaveBeenCalled();
  env.pan.onEnd({ translationY: 310, velocityY: 400 }, true);
  modal.props.onRequestClose();
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("keeps explicit sheet dismissal and persistent accessible errors with reduced motion", async () => {
  env.reduced = true;
  const onClose = vi.fn();
  await act(async () => tree.update(h(FeedbackRoot, {}, h(BottomSheet, { visible: true, title: "Test", onClose },
    h(InlineNotice, { kind: "critical", message: "Review history" })))));
  expect(env.pan.enabled).toBe(false);
  expect(tree.root.findByProps({ accessibilityRole: "alert" }).props.accessibilityLiveRegion).toBe("assertive");
  tree.root.findByProps({ label: "Close" }).props.onPress();
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("uses original proportional sheet dismissal in v2 after a half-height drag", async () => {
  const onClose = vi.fn();
  await act(async () => tree.update(h(RestoreGestureTiming.Provider, { value: true },
    h(FeedbackRoot, {}, h(BottomSheet, { visible: true, title: "Wallet", onClose }, "Body")))));
  tree.root.findByType("Modal").props.onShow();
  env.pan.onStart();
  env.pan.onUpdate({ translationY: 350 });
  env.pan.onEnd({ translationY: 350, velocityY: 400 }, true);
  expect(env.duration).toBe(145);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("retains the capsule and renews expiry when status changes",async()=>{
  await act(async()=>api.notify("Saved"));
  const capsule=tree.root.findByType("Animated");
  expect(tree.root.findByType("SuccessIcon")).toBeTruthy();
  expect(env.duration).toBe(220);
  await act(async()=>vi.advanceTimersByTime(3000));
  await act(async()=>api.notify("Offline","info"));
  await act(async()=>vi.advanceTimersByTime(500));
  expect(tree.root.findByType("Animated")).toBe(capsule);
  expect(tree.root.findByType("InfoIcon")).toBeTruthy();
  await act(async()=>vi.advanceTimersByTime(2900));
  expect(env.duration).toBe(175);
  expect(tree.root.findAllByType("Animated")).toHaveLength(0);
});

it("defers completion announcements under the privacy shield and drops a previous account's notice",async()=>{
  const show=covered=>act(async()=>tree.update(h(Covered.Provider,{value:covered},app())));
  await show(true);
  await act(async()=>api.notify("Transaction saved"));
  expect(env.announce).not.toHaveBeenCalled();
  await act(async()=>vi.advanceTimersByTime(5000));
  await show(false);
  expect(env.announce).toHaveBeenCalledExactlyOnceWith("Transaction saved");
  await show(true);
  await act(async()=>api.notify("Wallet created"));
  env.uid="new";
  await show(false);
  expect(env.announce).toHaveBeenCalledOnce();
});
