import { RestoreGestureTiming, enterCurve, settleTiming } from "@/utils/motion-profile";
import { useFeedback } from "@/hooks/use-feedback";
import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Keyboard, Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InputBoundary } from "./input-gesture";
import { Gesture, GestureDetector, type GestureType } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, runOnJS, SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useIsFocused, useNavigation, useNavigationState, usePreventRemove, useRoute } from "@react-navigation/native";
import { useAuth } from "@/context/auth-context";
import { ExitContext } from "@/hooks/use-draft-exit";
import { canPan, completeSwipe, eligible, exitGate, swipe, swipeBounds } from "@/utils/navigation-policy";
import { useMotionPolicy } from "./ui/motion";
import { navigationMotion } from "./ui/tokens";
import { useColors } from "./ui/theme";


const Reveal = createContext<{ target: SharedValue<string>; shift: SharedValue<number> } | null>(null);

export function RevealProvider({ children }: React.PropsWithChildren) {
  const target = useSharedValue("");
  const shift = useSharedValue(0);
  const value = useMemo(() => ({ target, shift }), [target, shift]);
  return <Reveal.Provider value={value}>{children}</Reveal.Provider>;
}

export function NavigationLayer({ children }: React.PropsWithChildren) {
  const { key, name } = useRoute();
  const reveal = useContext(Reveal)!;
  const focused = useIsFocused();
  const under = useAnimatedStyle(() => ({
    transform: [{ translateX: reveal.target.value === key ? reveal.shift.value : 0 }],
  }));
  return <Animated.View style={[{ flex: 1 }, under]} pointerEvents={focused ? "auto" : "none"}
    importantForAccessibility={focused ? "auto" : "no-hide-descendants"}>
    {name.startsWith("(modals)/") ? <Panel>{children}</Panel> : children}
  </Animated.View>;
}

function Panel({ children }: React.PropsWithChildren) {
  const feedback = useFeedback();
  const navigation = useNavigation();
  const route = useRoute();
  const previous = useNavigationState(state => state.routes[state.routes.findIndex(r => r.key === route.key) - 1]);
  const uid = useAuth().user?.uid;
  const owner = useRef(uid).current;
  const android = Platform.OS === "android";
  const allowed = android && owner === uid && eligible(route.name, previous?.name, uid);
  const focused = useIsFocused();
  const { reduced, refined = true } = useMotionPolicy();
  const originalTiming = useContext(RestoreGestureTiming);
  const tuned = refined && !originalTiming;
  const animate = allowed && !reduced;
  const { width: windowWidth } = useWindowDimensions();
  const [panelWidth, measure] = useState<number>();
  const width = panelWidth ?? windowWidth;
  const bounds = swipeBounds(width, useSafeAreaInsets().left);
  const panRef = useRef<GestureType | undefined>(undefined);
  const protectInput = useMemo(() => {
    function NativeInput({ children }: { children: React.ReactElement }) {
      const native = useMemo(() => Gesture.Native().blocksExternalGesture(panRef), []);
      return <GestureDetector gesture={native}>{children}</GestureDetector>;
    }
    return NativeInput;
  }, []);
  const c = useColors();
  const [gate] = useState(exitGate);
  const pending = useSyncExternalStore(gate.subscribe, gate.busy, gate.busy);
  const [leaving, setLeaving] = useState(false);
  const [keyboard, setKeyboard] = useState(() => Keyboard.isVisible());
  const reveal = useContext(Reveal)!;
  const x = useSharedValue(animate ? width : 0);
  const release = useRef(0);
  const dragging = useSharedValue(false);
  const start = useSharedValue(0);
  const closing = useSharedValue(false);
  const behind = previous?.key ?? "";
  const alive = useRef(false);
  // Follow the same position through drag, release and interruption.
  useAnimatedReaction(() => x.value, position => {
    if (!behind || !animate) return;
    if (position > 0) {
      if (reveal.target.value !== behind) reveal.target.value = behind;
      reveal.shift.value = (position - width) * swipe.parallax;
    } else if (reveal.target.value === behind) {
      reveal.target.value = "";
    }
  });

  useEffect(() => {
    alive.current = true;
    x.value = withTiming(0, { duration: navigationMotion.forward, easing: tuned ? enterCurve : Easing.out(Easing.cubic) });
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboard(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboard(false));
    return () => {
      alive.current = false;
      show.remove();
      hide.remove();
      if (reveal.target.value === behind) reveal.target.value = "";
    };
  }, [behind, tuned, reveal, x]);

  function restore(velocity = 0) {
    "worklet";
    closing.value = false;
    x.value = withTiming(0, tuned
      ? settleTiming(x.value, width, -velocity, navigationMotion.forward)
      : { duration: navigationMotion.cancel });
  }

  usePreventRemove(!!uid && uid === owner, ({ data }) => {
    const velocity = release.current;
    release.current = 0;
    const dispatch = () => {
      if (alive.current && navigation.isFocused()) navigation.dispatch(data.action);
    };
    const leave = () => {
      if (!animate) return dispatch();
      setLeaving(true);
      closing.value = true;
      const remaining = Math.max(0, width - x.value);
      const timing = tuned && velocity > 0 && !gate.dirty
        ? settleTiming(remaining, width, velocity, navigationMotion.close)
        : { duration: navigationMotion.close * remaining / width, easing: tuned ? enterCurve : Easing.out(Easing.cubic) };
      x.value = withTiming(width, timing, finished => {
        if (finished) runOnJS(dispatch)();
      });
    };
    const result = gate.request();
    if (result === "leave") return leave();
    if (!closing.value) restore();
    if (result === "ask") feedback.confirm({
      title: "Discard unsaved changes?", message: "Your changes have not been saved.",
      cancel: "Keep editing", action: "Discard", destructive: true,
      reject: () => gate.decide(false),
      accept: () => { if (gate.decide(true) && navigation.isFocused()) leave(); },
    });
  });

  const back = (speed: number) => {
    if (alive.current && navigation.isFocused() && navigation.canGoBack()) {
      release.current = speed;
      navigation.goBack();
    }
    else restore();
  };
  const pan = Gesture.Pan().withRef(panRef).enabled(bounds.width > 0 && canPan(allowed && !pending, focused, reduced, keyboard))
    .hitSlop(bounds).shouldCancelWhenOutside(false).maxPointers(1)
    .activeOffsetX(swipe.activate).failOffsetX(-swipe.vertical)
    .failOffsetY([-swipe.vertical, swipe.vertical])
    .onStart(() => {
      if (closing.value) return;
      dragging.value = true;
      cancelAnimation(x);
      start.value = x.value;
    })
    .onUpdate(e => {
      if (closing.value) return;
      x.value = Math.min(width, Math.max(0, start.value + e.translationX));
    })
    .onEnd((e, success) => {
      if (closing.value) return;
      dragging.value = false;
      if (success && completeSwipe(e.translationX, e.velocityX, width)) runOnJS(back)(e.velocityX);
      else restore(e.velocityX);
    })
    .onFinalize((_, success) => { if (!success && dragging.value && !closing.value) { dragging.value = false; restore(); } });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }],
    elevation: x.value > 0 ? 6 : 0 }));
  return <ExitContext.Provider value={gate}>
    <GestureDetector gesture={pan}>
      <Animated.View onLayout={event => measure(event.nativeEvent.layout.width)}
        pointerEvents={leaving || pending ? "none" : "auto"} style={[{ flex: 1, backgroundColor: c.canvas }, style]}>
        <InputBoundary.Provider value={android ? protectInput : null}>
          {uid && owner === uid ? children : null}
        </InputBoundary.Provider>
      </Animated.View>
    </GestureDetector>
  </ExitContext.Provider>;
}
