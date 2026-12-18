import { act, createElement as h, useContext } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { InputGesture } from "../components/input-gesture";
import { swipeBounds } from "../utils/navigation-policy";
import { defaultMotionProfile, RefinedMotion, RestoreGestureTiming } from "../utils/motion-profile";
import { NavigationLayer, RevealProvider } from "../components/navigation-layer";
import { useDraftExit } from "../hooks/use-draft-exit";

const probe = vi.hoisted(() => ({
  events: {}, dispatch: vi.fn(), prompt: vi.fn(), renders: 0, remove: vi.fn(),
  route: { name: "(modals)/wallet-modal", key: "edit" },
}));
vi.mock("@/context/auth-context", () => ({ useAuth: () => ({ user: { uid: probe.uid ?? "a" } }) }));
vi.mock("@/components/ui/motion", () => ({ useMotionPolicy: () => ({ reduced: false }) }));
vi.mock("@/components/ui/theme", () => ({ useColors: () => ({ canvas: "black" }) }));
vi.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ left: 0 }) }));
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
  Gesture: { Native: () => ({ blocksExternalGesture: ref => ({ blocked: ref }) }), Pan() {
    const pan = {};
    for (const method of ["withRef","shouldCancelWhenOutside","enabled","hitSlop","maxPointers","activeOffsetX","failOffsetX","failOffsetY",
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
    withTiming: (value, options, end) => { probe.duration = options.duration; end?.(true); return value; },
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

it("restores fixed cancel and proportional completion only in the v2 candidate", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let tree;
  try {
    await act(async () => { tree = create(h(RestoreGestureTiming.Provider, { value: true },
      h(RevealProvider, {}, h(NavigationLayer, {}, h("input"))))); });
    const pan = probe.events;
    const drag = { translationX: 200, velocityX: 350 };
    pan.onStart(); pan.onUpdate(drag); pan.onEnd(drag, false);
    expect(probe.duration).toBe(130);
    await act(async () => { pan.onStart(); pan.onUpdate(drag); pan.onEnd(drag, true); });
    expect(probe.duration).toBe(105);
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});

// Model inclusive Android hitSlop at DOWN. Native arbitration still needs device checks.
const starts = ({ left, width }, x) => width > 0 && x >= -left && x <= width - left;
it.each([320, 360, 400, 420, 480, 820])("uses 28 dp through midpoint on a %i dp viewport", width => {
  const band = swipeBounds(width);
  expect(band).toEqual({ left: -28, width: width / 2 - 28 });
  for (const x of [28, width * .25, width * .45, width * .5]) expect(starts(band, x)).toBe(true);
  for (const x of [0, 27.99, width * .5 + .01, width * .9]) expect(starts(band, x)).toBe(false);
});

it("honors a larger left inset and disables an empty start interval", () => {
  expect(swipeBounds(800, 48)).toEqual({ left: -48, width: 352 });
  expect(starts(swipeBounds(56), 28)).toBe(false);
});

async function withPanel(child, check) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let tree;
  const app = () => h(RevealProvider, {}, h(NavigationLayer, {}, child));
  try {
    await act(async () => { tree = create(app()); });
    await check(tree, probe.events, () => tree.update(app()));
  } finally {
    await act(async () => tree?.unmount());
    delete probe.uid;
    vi.unstubAllGlobals();
  }
}

it("defaults to v2 and keeps full viewport timing through layout changes", async () => {
  function Profile() {
    return h("profile", { refined: useContext(RefinedMotion), restored: useContext(RestoreGestureTiming) });
  }
  expect(defaultMotionProfile).toBe(2);
  await withPanel(h(Profile), async (tree, pan) => {
    expect(tree.root.findByType("profile").props).toMatchObject({ refined: true, restored: true });
    for (const width of [360, 780, 400]) {
      await act(async () => tree.root.findAllByType("animated")[1].props.onLayout({ nativeEvent: { layout: { width } } }));
      expect(pan.hitSlop).toEqual(swipeBounds(width));
    }
    const drag = { translationX: 200, velocityX: 350 };
    pan.onStart(); pan.onUpdate(drag); pan.onEnd(drag, false);
    expect(probe.duration).toBe(130);
    await act(async () => { pan.onStart(); pan.onUpdate(drag); pan.onEnd(drag, true); });
    expect(probe.duration).toBe(105);
  });
});

it("requires a valid down, rightward intent and one pointer, then tracks past midpoint", async () => {
  await withPanel(h("child"), (tree, pan) => {
    expect(pan).toMatchObject({ activeOffsetX: 16, failOffsetX: -10, failOffsetY: [-10,10],
      maxPointers: 1, shouldCancelWhenOutside: false });
    const position = () => tree.root.findAllByType("animated")[1].props.style[1]().transform[0].translateX;
    function drag(x, dx, dy) {
      if (!starts(pan.hitSlop, x) || dx <= pan.activeOffsetX || dy < pan.failOffsetY[0] || dy > pan.failOffsetY[1]) return;
      pan.onStart();
      pan.onUpdate({ translationX: dx });
    }
    drag(12, 100, 0); drag(260, -80, 0); drag(202, 80, 0);
    drag(100, 0, 0); drag(100, -32, 0); drag(100, 20, 40);
    expect(position()).toBe(0);
    drag(180, 160, 3);
    expect(position()).toBe(160);
  });
});

it("registers the native input as a blocker and isolates the mounted panel on owner change", async () => {
  await withPanel(h(InputGesture, {}, h("input")), async (tree, pan, update) => {
    expect(tree.root.findAllByType("detector")[1].props.gesture.blocked).toBe(pan.withRef);
    probe.uid = "other";
    await act(async () => update());
    expect(pan.enabled).toBe(false);
    expect(tree.root.findAllByType("input")).toHaveLength(0);
  });
});

it("keeps chart taps on the root outside the detector", async () => {
  const name = probe.route.name;
  probe.route.name = "(tabs)";
  try {
    await withPanel(h("chart"), tree => {
      expect(tree.root.findAllByType("detector")).toHaveLength(0);
      expect(tree.root.findByType("chart")).toBeTruthy();
    });
  } finally { probe.route.name = name; }
});

it("cleans up listeners across 25 interrupted and completed modal visits",async()=>{
  const removes=probe.remove.mock.calls.length;
  const actions=probe.dispatch.mock.calls.length;
  for(let i=0;i<25;i++) await withPanel(h("input"),async(_,pan)=>{
    const drag={translationX:240,velocityX:350};
    pan.onStart();pan.onUpdate(drag);pan.onEnd(drag,false);
    await act(async()=>{pan.onStart();pan.onUpdate(drag);pan.onEnd(drag,true);});
  });
  expect(probe.remove.mock.calls.length-removes).toBe(50);
  expect(probe.dispatch.mock.calls.length-actions).toBe(25);
});
