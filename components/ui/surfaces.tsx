import { TabHeight } from "./tab-clearance";
import { Covered } from "@/context/device-lock";
import { glass, elevation, radius, space } from "./tokens";
import React, { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { Button } from "./controls";
import { enter, useMotionPolicy } from "./motion";
import { Label, useColors, useLayout } from "./theme";

export function Reveal(props: import("react-native").ViewProps) {
  const { reduced, content } = useMotionPolicy();
  return <Animated.View entering={reduced ? undefined : content ?? enter} {...props} />;
}

export function Screen({ children }: React.PropsWithChildren) {
  const c = useColors();
  const { contentWidth } = useLayout();
  const floating=React.useContext(TabHeight)>0;
  return (
    <SafeAreaView edges={floating ? ["top","left","right"] : undefined} style={{ flex: 1, backgroundColor: c.canvas }}>
      <View style={{ flex: 1, width: "100%", maxWidth: contentWidth, alignSelf: "center" }}>
        {children}
      </View>
    </SafeAreaView>
  );
}

export function Header({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
      <Label accessibilityRole="header" variant="screenTitle" style={{ flex: 1 }}>{title}</Label>
      {action}
    </View>
  );
}

export function Skeleton({ label = "Loading" }: { label?: string }) {
  const c = useColors();
  const { content } = useMotionPolicy();
  return (
    <Animated.View entering={content}>
    <View accessible accessibilityRole="progressbar" accessibilityState={{ busy: true }}
      accessibilityLabel={label} style={{ padding: space.lg, gap: space.sm, backgroundColor: c.surface,
        borderRadius: radius.md }}>
      {[60, 35].map(width => <View key={width} style={{ width: `${width}%`, height: 16,
        borderRadius: radius.sm, backgroundColor: c.raised }} />)}
    </View>
    </Animated.View>
  );
}

export function EmptyState({ title, hint }: { title: string; hint: string }) {
  const c = useColors();
  const { content } = useMotionPolicy();
  return (
    <Animated.View entering={content}>
    <View style={{ padding: space.xl, alignItems: "center", gap: space.sm, borderRadius: radius.lg, backgroundColor: c.surface }}>
      <Label accessibilityRole="header" variant="section" style={{ textAlign: "center" }}>{title}</Label>
      <Label tone="muted" style={{ textAlign: "center" }}>{hint}</Label>
    </View>
    </Animated.View>
  );
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return (
    <View style={{ gap: space.md }}>
      <Label accessibilityRole="alert" accessibilityLiveRegion="polite" tone="expense">{message}</Label>
      <Button secondary label="Try again" onPress={retry} />
    </View>
  );
}

export type Overlay = React.PropsWithChildren<{ visible: boolean; title: string; onClose: () => void }>;

export function ModalContainer({ visible, title, onClose, children, sheet }: Overlay & { sheet?: boolean }) {
  const covered = React.useContext(Covered);
  const c = useColors();
  const { reduced } = useMotionPolicy();
  return (
    <Modal animationType={reduced ? "none" : "fade"} transparent visible={visible && !covered} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1, backgroundColor: c.veil }}>
        <Pressable accessible={false} onPress={onClose} style={StyleSheet.absoluteFill} />
        <SafeAreaView pointerEvents="box-none" style={{ flex: 1, justifyContent: sheet ? "flex-end" : "center",
          alignItems: "center", paddingHorizontal: sheet ? 0 : space.lg }}>
          <Animated.View accessibilityViewIsModal
            style={[elevation.floating, { width: "100%", maxWidth: sheet ? 640 : 440,
              maxHeight: "90%", ...glass(c,"floating"), borderRadius: radius.lg,
              padding: space.xl, gap: space.lg }]}>
            <Header title={title} />
            <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}>{children}</ScrollView>
            <Button secondary label="Close" onPress={onClose} />
          </Animated.View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const SheetContext = React.createContext<React.ComponentType<Overlay> | null>(null);
export const SheetDismiss = React.createContext<((after?: () => void) => void) | null>(null);

export function BottomSheet(props: Overlay) {
  const Sheet = React.useContext(SheetContext);
  if (Sheet) return props.visible ? <Sheet {...props} /> : null;
  return <ModalContainer {...props} sheet />;
}
