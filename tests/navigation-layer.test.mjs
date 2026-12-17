import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { NavigationLayer, RevealProvider } from "../components/navigation-layer";
import { useDraftExit } from "../hooks/use-draft-exit";

const probe = vi.hoisted(() => ({
  events: {}, dispatch: vi.fn(), prompt: vi.fn(), renders: 0, remove: vi.fn(),
  route: { name: "(modals)/wallet-modal", key: "edit" },
}));
vi.mock("@/context/auth-context", () => ({ useAuth: () => ({ user: { uid: "a" } }) }));
vi.mock("@/components/ui/motion", () => ({ useMotionPolicy: () => ({ reduced: false }) }));
vi.mock("@/components/ui/theme", () => ({ useColors: () => ({ canvas: "black" }) }));
vi.mock("react-native", () => ({
  Platform: { OS: "android" }, Alert: { alert: probe.prompt },
  Keyboard: { isVisible: () => false, addListener: () => ({ remove: probe.remove }) },
  useWindowDimensions: () => ({ width: 400 }),
}));
vi.mock("@react-navigation/native", () => ({
  useIsFocused: () => true, useRoute: () => probe.route,
  useNavigationState: selector => selector({ routes: [{ name: "(tabs)", key: "root" }, probe.route] }),
  usePreventRemove: (enabled, fn) => { if (enabled) probe.exit = fn; },
  useNavigation: () => ({ isFocused: () => true, canGoBack: () => true, dispatch: probe.dispatch,
    goBack: () => probe.exit({ data: { action: { type: "POP", source: "edit" } } }) }),
}));
vi.mock("react-native-gesture-handler", () => ({
  GestureDetector: "detector",
  Gesture: { Pan() {
    const pan = {};
    for (const method of ["enabled","hitSlop","maxPointers","activeOffsetX","failOffsetX","failOffsetY",
      "onStart","onUpdate","onEnd","onFinalize"]) pan[method] = value => { probe.events[method] = value; return pan; };
    return pan;
  } },
}));
vi.mock("react-native-reanimated", async () => {
  const { useRef } = await import("react");
  return {
    default: { View: "animated" }, useSharedValue: value => useRef({ value }).current,
    useAnimatedStyle: fn => fn, useAnimatedReaction: () => {}, cancelAnimation: () => {},
    Easing: { out: fn => fn }, runOnJS: fn => fn,
    withTiming: (value, options, end) => { end?.(true); return value; },
  };
});

it("drags the mounted screen, restores on cancellation and dispatches only one approved action", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let tree;
  function Draft() {
    probe.renders++;
    useDraftExit(true);
    return h("input", { value: "0.29" });
  }
  try {
    await act(async () => { tree = create(h(RevealProvider, {}, h(NavigationLayer, {}, h(Draft)))); });
    const position = () => tree.root.findAllByType("animated")[1].props.style[1]().transform[0].translateX;
    const drag = { translationX: 220, velocityX: 0 };
    const pan = probe.events;
    expect(pan.enabled).toBe(true);
    pan.onStart();
    for (let translationX = 20; translationX <= 220; translationX++) pan.onUpdate({ translationX });
    expect(position()).toBe(220);
    expect(probe.renders).toBe(1);
    pan.onEnd(drag, false);
    expect(position()).toBe(0);
    expect(probe.prompt).not.toHaveBeenCalled();
    pan.onStart();
    pan.onUpdate(drag);
    pan.onEnd(drag, true);
    expect(position()).toBe(0);
    probe.prompt.mock.calls[0][2][0].onPress();
    expect(tree.root.findByType("input").props.value).toBe("0.29");
    expect(probe.dispatch).not.toHaveBeenCalled();
    pan.onEnd(drag, true);
    const discard = probe.prompt.mock.calls[1][2][1];
    await act(async () => { discard.onPress(); discard.onPress(); });
    expect(probe.dispatch).toHaveBeenCalledExactlyOnceWith({ type: "POP", source: "edit" });
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
  expect(probe.remove).toHaveBeenCalledTimes(2);
});
