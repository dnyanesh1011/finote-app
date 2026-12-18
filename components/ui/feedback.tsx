import { CheckCircle, Info } from "phosphor-react-native";
import { Covered } from "@/context/device-lock";
import { glass, feedbackMotion as timing, radius, space } from "./tokens";
import { RestoreGestureTiming, enterCurve, exitCurve, refinement, settleTiming } from "@/utils/motion-profile";
import React, { useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { AccessibilityInfo, findNodeHandle, Keyboard, KeyboardAvoidingView, Modal, Platform,
  Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, FadeIn, FadeOut, runOnJS, useAnimatedStyle,
  useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useAuth } from "@/context/auth-context";
import { FeedbackContext } from "@/hooks/use-feedback";
import { createFeedback, Decision, dismissSheet, Notice } from "@/utils/feedback";
import { Button } from "./controls";
import { useMotionPolicy } from "./motion";
import { Overlay, SheetContext, SheetDismiss } from "./surfaces";
import { Label, useColors } from "./theme";

type Store = ReturnType<typeof createFeedback>;

export function FeedbackRoot({ children }: React.PropsWithChildren) {
  const uid = useAuth().user?.uid;
  const store = useMemo(() => createFeedback(uid), [uid]);
  useLayoutEffect(() => {
    store.activate();
    return () => store.dispose();
  }, [store]);
  return <FeedbackContext.Provider value={store}>
    <SheetContext.Provider value={InteractiveSheet}>{children}</SheetContext.Provider>
    <Host key={store.owner ?? "guest"} store={store} />
  </FeedbackContext.Provider>;
}

function Host({ store }: { store: Store }) {
  const { toast, dialog } = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  const { refined = true } = useMotionPolicy();
  if (dialog) return <DecisionDialog store={store} dialog={dialog} />;
  return toast ? <Toast key={refined ? "notice" : toast.kind + toast.message} toast={toast} store={store} /> : null;
}

function Toast({ toast, store }: { toast: Notice; store: Store }) {
  const { reduced, refined = true } = useMotionPolicy();
  const c = useColors();
  const { top } = useSafeAreaInsets();
  const progress = useSharedValue(reduced ? 1 : 0);
  const steady = React.useContext(RestoreGestureTiming);
  const covered=React.useContext(Covered);
  const previous = useRef<Notice | null>(null);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (progress.value - 1) * refinement.toastLift }, {scale:0.96+0.04*progress.value}],
  }));
  useLayoutEffect(() => {
    if (covered) return;
    if (previous.current !== toast) AccessibilityInfo.announceForAccessibility(toast.message);
    const replacement = previous.current !== null && previous.current !== toast;
    previous.current = toast;
    if (refined && !reduced) {
      if (replacement && !steady && progress.value > refinement.replacementFloor) {
        progress.value = withTiming(refinement.replacementFloor, { duration: timing.exit / 3 }, finished => {
          if (finished) progress.value = withTiming(1, { duration: timing.exit, easing: enterCurve });
        });
      } else progress.value = withTiming(1, { duration: timing.toast, easing: enterCurve });
    } else progress.value = 1;
    const expire = () => store.expire(toast);
    const timer = setTimeout(() => {
      if (!refined || reduced) return expire();
      progress.value = withTiming(0, { duration: timing.toastExit, easing: exitCurve }, done => {
        if (done) runOnJS(expire)();
      });
    }, timing.hold);
    return () => { clearTimeout(timer); cancelAnimation(progress); };
  }, [toast, store, progress, refined, reduced, steady, covered]);
  const Icon=toast.kind==="success" ? CheckCircle : Info;
  return <Animated.View pointerEvents="none" entering={reduced || refined ? undefined : FadeIn.duration(timing.toast)}
    exiting={reduced || refined ? undefined : FadeOut.duration(timing.toastExit)}
    style={[refined && style, { position: "absolute", top: top + 64, alignSelf: "center",
      maxWidth: "90%", ...glass(c,"floating"), borderRadius:radius.pill,
      flexDirection:"row",alignItems:"center",gap:space.sm,paddingVertical:space.md,
      paddingHorizontal:space.xl,elevation:3,shadowOpacity:0.09,shadowRadius:8 }]}>
    <Icon size={20} weight="fill" color={toast.kind==="success" ? c.income : c.accent} />
    <Label variant="primary" style={{flexShrink:1}}>{toast.message}</Label>
  </Animated.View>;
}

const DecisionDialog = React.memo(function DecisionDialog({ store, dialog }: { store: Store; dialog: Decision }) {
  return <Surface title={dialog.title} cancel={dialog.cancel}
    onClose={() => store.retire(dialog)} onDecision={accept => store.decide(dialog, accept)}
    action={dialog.action} destructive={dialog.destructive}>
    <Label>{dialog.message}</Label>
  </Surface>;
});

function InteractiveSheet({ title, children, onClose }: Overlay) {
  return <Surface sheet title={title} cancel="Close" onClose={onClose}>{children}</Surface>;
}

type SurfaceProps = React.PropsWithChildren<{ sheet?: boolean; title: string; cancel: string;
  onClose: () => void; action?: string; destructive?: boolean; onDecision?: (accept: boolean) => void }>;

function Surface({ sheet, title, cancel, onClose, action, destructive, onDecision, children }: SurfaceProps) {
  const covered = React.useContext(Covered);
  const { reduced, refined = true } = useMotionPolicy();
  const c = useColors();
  const { height } = useWindowDimensions();
  const restore = React.useContext(RestoreGestureTiming);
  const tuned = refined && !(sheet && restore);
  const measured = useSharedValue(height);
  const offset = useSharedValue(reduced ? 0 : 1);
  const origin = useSharedValue(0);
  const closing = useSharedValue(false);
  const locked = useRef(false);
  const alive = useRef(false);
  const heading = useRef<View>(null);
  useLayoutEffect(() => {
    alive.current = true;
    Keyboard.dismiss();
    return () => { alive.current = false; };
  }, []);
  function show() {
    if (locked.current) return;
    offset.value = withTiming(0, { duration: reduced ? 0 : sheet ? timing.sheet : timing.dialog,
      easing: tuned ? enterCurve : Easing.out(Easing.cubic) });
    const tag = findNodeHandle(heading.current);
    if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
  }
  function close(after?: () => void, velocity = 0, accept = false) {
    if (locked.current || !alive.current) return;
    locked.current = true;
    closing.value = true;
    onDecision?.(accept);
    after?.();
    function finish() {
      if (alive.current) onClose();
    }
    if (reduced) return finish();
    const duration = sheet ? Math.min(timing.sheet, 1000 * measured.value / Math.max(1, velocity)) : timing.exit;
    const remaining = Math.max(0, 1 - offset.value);
    const config = tuned && sheet && velocity > 0
      ? settleTiming(remaining * measured.value, measured.value, velocity, timing.sheet)
      : { duration: duration * remaining, easing: tuned ? exitCurve : Easing.out(Easing.cubic) };
    offset.value = withTiming(1, config, done => { if (done) runOnJS(finish)(); });
  }
  const cancelOnly = () => close();
  const release = (velocity: number) => close(undefined, velocity);
  const pan = Gesture.Pan().enabled(!!sheet && !reduced).maxPointers(1)
    .activeOffsetY(8).failOffsetX([-12, 12])
    .onStart(() => {
      if (closing.value) return;
      cancelAnimation(offset);
      origin.value = offset.value;
    })
    .onUpdate(event => {
      if (!closing.value) offset.value = Math.max(0, Math.min(1, origin.value + event.translationY / measured.value));
    })
    .onEnd((event, success) => {
      if (closing.value) return;
      const travel = event.translationY + (refined ? origin.value * measured.value : 0);
      if (success && event.translationY > 24 && dismissSheet(travel, event.velocityY, measured.value)) runOnJS(release)(event.velocityY);
      else offset.value = withSpring(0, { ...timing.settle, velocity: event.velocityY / measured.value });
    });
  const backdrop = useAnimatedStyle(() => ({ opacity: 1 - offset.value }));
  const panel = useAnimatedStyle(() => ({
    opacity: sheet ? 1 : 1 - offset.value,
    transform: sheet || !refined ? [{ translateY: offset.value * (sheet ? measured.value : 12) }] :
      [{ translateY: offset.value * refinement.dialogLift }, { scale: 1 - (1 - refinement.dialogScale) * offset.value }],
  }));
  return <Modal transparent visible={!covered} animationType="none" onShow={show} onRequestClose={cancelOnly}>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.veil }, backdrop]}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={cancelOnly} />
        </Animated.View>
        <SafeAreaView pointerEvents="box-none" style={{ flex: 1, justifyContent: sheet ? "flex-end" : "center",
          alignItems: "center", paddingHorizontal: sheet ? 0 : space.lg }}>
          <Animated.View accessibilityViewIsModal onAccessibilityEscape={cancelOnly}
            onLayout={sheet ? e => { measured.value = Math.max(1, e.nativeEvent.layout.height + 48); } : undefined}
            style={[{ maxHeight: "92%", width: "100%", maxWidth: sheet ? 640 : 440,
              ...glass(c,"floating"), borderTopWidth:2, borderRadius: radius.lg, padding: space.lg, gap: space.md }, panel]}>
            {sheet && <GestureDetector gesture={pan}>
              <Animated.View accessible={false} style={{ height: 48, justifyContent: "center", alignItems: "center" }}>
                <View style={{ width: 42, height: 5, borderRadius: radius.pill, backgroundColor: c.outline }} />
              </Animated.View>
            </GestureDetector>}
            <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space.lg }}>
              <View ref={heading} accessible accessibilityRole="header" accessibilityLabel={title}>
                <Label variant="section" tone={destructive ? "expense" : "ink"}>{title}</Label>
              </View>
              <SheetDismiss.Provider value={close}>{children}</SheetDismiss.Provider>
              {!sheet && <Button label={cancel} secondary={!destructive} onPress={cancelOnly} />}
              {action && onDecision && <Button label={action} secondary={destructive} onPress={() => close(undefined, 0, true)} />}
            </ScrollView>
            {sheet && <Button label={cancel} secondary onPress={cancelOnly} />}
          </Animated.View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </GestureHandlerRootView>
  </Modal>;
}
