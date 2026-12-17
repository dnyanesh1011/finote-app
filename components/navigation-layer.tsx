import { useFeedback } from "@/hooks/use-feedback";
import React, { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Keyboard, Platform, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, runOnJS, SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useIsFocused, useNavigation, useNavigationState, usePreventRemove, useRoute } from "@react-navigation/native";
import { useAuth } from "@/context/auth-context";
import { ExitContext } from "@/hooks/use-draft-exit";
import { canPan, completeSwipe, eligible, exitGate, swipe } from "@/utils/navigation-policy";
import { useMotionPolicy } from "./ui/motion";
import { navigationMotion } from "./ui/tokens";
import { useColors } from "./ui/theme";


const Reveal = createContext<SharedValue<{ key: string; shift: number }> | null>(null);

export function RevealProvider({ children }: React.PropsWithChildren) {
  const value = useSharedValue({ key: "", shift: 0 });
  return <Reveal.Provider value={value}>{children}</Reveal.Provider>;
}

export function NavigationLayer({ children }: React.PropsWithChildren) {
  const { key, name } = useRoute();
  const reveal = useContext(Reveal)!;
  const focused = useIsFocused();
  const under = useAnimatedStyle(() => ({
    transform: [{ translateX: reveal.value.key === key ? reveal.value.shift : 0 }],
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
  const { reduced } = useMotionPolicy();
  const animate = allowed && !reduced;
  const { width } = useWindowDimensions();
  const c = useColors();
  const [gate] = useState(exitGate);
  const pending = useSyncExternalStore(gate.subscribe, gate.busy, gate.busy);
  const [leaving, setLeaving] = useState(false);
  const [keyboard, setKeyboard] = useState(() => Keyboard.isVisible());
  const reveal = useContext(Reveal)!;
  const x = useSharedValue(animate ? width : 0);
  const start = useSharedValue(0);
  const closing = useSharedValue(false);
  const behind = previous?.key ?? "";
  const alive = useRef(false);
  // Follow the same position through drag, release and interruption.
  useAnimatedReaction(() => x.value, position => {
    if (!behind || !animate) return;
    if (position > 0) {
      reveal.value = { key: behind, shift: (position - width) * swipe.parallax };
    } else if (reveal.value.key === behind) {
      reveal.value = { key: "", shift: 0 };
    }
  });

  useEffect(() => {
    alive.current = true;
    x.value = withTiming(0, { duration: navigationMotion.forward, easing: Easing.out(Easing.cubic) });
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboard(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboard(false));
    return () => {
      alive.current = false;
      show.remove();
      hide.remove();
      if (reveal.value.key === behind) reveal.value = { key: "", shift: 0 };
    };
  }, [behind, reveal, x]);

  function restore() {
    "worklet";
    closing.value = false;
    x.value = withTiming(0, { duration: navigationMotion.cancel });
  }

  usePreventRemove(!!uid && uid === owner, ({ data }) => {
    const dispatch = () => {
      if (alive.current && navigation.isFocused()) navigation.dispatch(data.action);
    };
    const leave = () => {
      if (!animate) return dispatch();
      setLeaving(true);
      closing.value = true;
      x.value = withTiming(width, { duration: navigationMotion.close * (1 - x.value / width),
        easing: Easing.out(Easing.cubic) }, finished => {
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

  const back = () => {
    if (alive.current && navigation.isFocused() && navigation.canGoBack()) navigation.goBack();
    else restore();
  };
  const pan = Gesture.Pan().enabled(canPan(allowed && !pending, focused, reduced, keyboard))
    .hitSlop({ left: -swipe.inset, width: swipe.strip }).maxPointers(1)
    .activeOffsetX(swipe.activate).failOffsetX(-swipe.vertical)
    .failOffsetY([-swipe.vertical, swipe.vertical])
    .onStart(() => {
      if (closing.value) return;
      cancelAnimation(x);
      start.value = x.value;
    })
    .onUpdate(e => {
      if (closing.value) return;
      x.value = Math.min(width, Math.max(0, start.value + e.translationX));
    })
    .onEnd((e, success) => {
      if (closing.value) return;
      if (success && completeSwipe(e.translationX, e.velocityX, width)) runOnJS(back)();
      else restore();
    })
    .onFinalize((_, success) => { if (!success && !closing.value && x.value > 0) restore(); });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }],
    elevation: x.value > 0 ? 6 : 0 }));
  return <ExitContext.Provider value={gate}>
    <GestureDetector gesture={pan}>
      <Animated.View pointerEvents={leaving || pending ? "none" : "auto"} style={[{ flex: 1, backgroundColor: c.canvas }, style]}>
        {uid && owner === uid ? children : null}
      </Animated.View>
    </GestureDetector>
  </ExitContext.Provider>;
}
