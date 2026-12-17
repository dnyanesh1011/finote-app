import React, { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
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
import { elevation, feedbackMotion as timing, radius, space } from "./tokens";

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
  if (dialog) return <DecisionDialog store={store} dialog={dialog} />;
  return toast ? <Toast key={toast.kind + toast.message} toast={toast} store={store} /> : null;
}

function Toast({ toast, store }: { toast: Notice; store: Store }) {
  const { reduced } = useMotionPolicy();
  const c = useColors();
  const { top } = useSafeAreaInsets();
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(toast.message);
    const timer = setTimeout(() => store.expire(toast), timing.hold);
    return () => clearTimeout(timer);
  }, [toast, store]);
  return <Animated.View pointerEvents="none" entering={reduced ? undefined : FadeIn.duration(timing.toast)}
    exiting={reduced ? undefined : FadeOut.duration(timing.exit)}
    style={[elevation.floating, { position: "absolute", top: top + 64, alignSelf: "center",
      maxWidth: "90%", backgroundColor: c.raised, borderRadius: radius.lg, paddingVertical: space.md,
      paddingHorizontal: space.lg, borderWidth: 1, borderColor: c.outline }]}>
    <Label variant="label" tone={toast.kind === "success" ? "income" : "ink"}>{toast.message}</Label>
  </Animated.View>;
}

function DecisionDialog({ store, dialog }: { store: Store; dialog: Decision }) {
  return <Surface title={dialog.title} cancel={dialog.cancel}
    onClose={() => store.settle(dialog, "cancel")} onAccept={() => store.settle(dialog, "accept")}
    action={dialog.action} destructive={dialog.destructive}>
    <Label>{dialog.message}</Label>
  </Surface>;
}

function InteractiveSheet({ title, children, onClose }: Overlay) {
  return <Surface sheet title={title} cancel="Close" onClose={onClose}>{children}</Surface>;
}

type SurfaceProps = React.PropsWithChildren<{ sheet?: boolean; title: string; cancel: string;
  onClose: () => void; action?: string; destructive?: boolean; onAccept?: () => void }>;

function Surface({ sheet, title, cancel, onClose, action, destructive, onAccept, children }: SurfaceProps) {
  const { reduced } = useMotionPolicy();
  const c = useColors();
  const { height } = useWindowDimensions();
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
      easing: Easing.out(Easing.cubic) });
    const tag = findNodeHandle(heading.current);
    if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
  }
  function close(after?: () => void, velocity = 0) {
    if (locked.current || !alive.current) return;
    locked.current = true;
    closing.value = true;
    function finish() {
      if (!alive.current) return;
      if (after) after();
      else onClose();
    }
    if (reduced) return finish();
    const duration = sheet ? Math.min(timing.sheet, 1000 * measured.value / Math.max(1, velocity)) : timing.exit;
    offset.value = withTiming(1, { duration: duration * (1 - offset.value),
      easing: Easing.out(Easing.cubic) }, done => { if (done) runOnJS(finish)(); });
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
      if (success && dismissSheet(event.translationY, event.velocityY, measured.value)) runOnJS(release)(event.velocityY);
      else offset.value = withSpring(0, { ...timing.settle, velocity: event.velocityY / measured.value });
    });
  const backdrop = useAnimatedStyle(() => ({ opacity: 1 - offset.value }));
  const panel = useAnimatedStyle(() => ({
    opacity: sheet ? 1 : 1 - offset.value,
    transform: [{ translateY: offset.value * (sheet ? measured.value : 12) }],
  }));
  return <Modal transparent visible animationType="none" onShow={show} onRequestClose={cancelOnly}>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.veil }, backdrop]}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={cancelOnly} />
        </Animated.View>
        <SafeAreaView pointerEvents="box-none" style={{ flex: 1, justifyContent: sheet ? "flex-end" : "center",
          alignItems: "center", paddingHorizontal: sheet ? 0 : space.lg }}>
          <Animated.View accessibilityViewIsModal onAccessibilityEscape={cancelOnly}
            onLayout={e => { measured.value = Math.max(1, e.nativeEvent.layout.height + 48); }}
            style={[elevation.floating, { maxHeight: "92%", width: "100%", maxWidth: sheet ? 640 : 440,
              backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md }, panel]}>
            {sheet && <GestureDetector gesture={pan}>
              <Animated.View accessible={false} style={{ height: 48, justifyContent: "center", alignItems: "center" }}>
                <View style={{ width: 42, height: 5, borderRadius: radius.pill, backgroundColor: c.outline }} />
              </Animated.View>
            </GestureDetector>}
            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space.lg }}>
              <View ref={heading} accessible accessibilityRole="header" accessibilityLabel={title}>
                <Label variant="heading" tone={destructive ? "expense" : "ink"}>{title}</Label>
              </View>
              <SheetDismiss.Provider value={close}>{children}</SheetDismiss.Provider>
              {!sheet && <Button label={cancel} secondary={!destructive} onPress={cancelOnly} />}
              {action && onAccept && <Button label={action} secondary={destructive} onPress={() => close(onAccept)} />}
            </ScrollView>
            {sheet && <Button label={cancel} secondary onPress={cancelOnly} />}
          </Animated.View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </GestureHandlerRootView>
  </Modal>;
}
