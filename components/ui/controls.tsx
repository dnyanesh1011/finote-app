import { glass, motion, radius, space } from "./tokens";
import { InputGesture } from "../input-gesture";
import React, { ReactNode, useState } from "react";
import { ActivityIndicator, Pressable, TextInput, TextInputProps, View } from "react-native";
import { dockFrame, Frame } from "@/utils/tab-motion";
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useMotionPolicy, usePressFeedback, useSelection } from "./motion";
import { Label, useColors, useLayout, useType } from "./theme";

type Action = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  secondary?: boolean;
};

export function Button({ label, onPress, disabled, loading, secondary, icon }: Action & { icon?: ReactNode }) {
  const c = useColors();
  const last = React.useRef<{ label: string; time: number } | null>(null);
  const blocked = !!(disabled || loading);
  const feedback = usePressFeedback(blocked);
  return (
    <Animated.View style={feedback.style}>
      <Pressable
        accessibilityRole="button" accessibilityLabel={label}
        accessibilityState={{ disabled: blocked, busy: !!loading }}
        disabled={blocked} pressRetentionOffset={motion.retention}
        onPressIn={() => feedback.press(true)}
        onPressOut={() => feedback.press(false)}
        onPress={() => {
          const now = performance.now();
          if (blocked || (last.current?.label === label && now - last.current.time < motion.repeatGuard)) return;
          last.current = { label, time: now };
          feedback.tick();
          onPress();
        }}
        style={({ pressed }) => ({
          alignItems: "center", justifyContent: "center", minHeight: 48, minWidth: 48,
          paddingHorizontal: icon ? space.sm : secondary ? space.md : space.lg, paddingVertical: secondary ? space.sm : space.md,
          ...(secondary ? (!icon && !c.previous ? {backgroundColor:c.accent+"14"} : glass(c, "control")) : { backgroundColor: c.action }),
          borderRadius: icon ? radius.pill : radius.md,
          opacity: blocked ? motion.disabledOpacity : pressed ? motion.pressedOpacity : 1,
        })}
      >
        {loading ? <ActivityIndicator color={secondary ? c.ink : c.onAction} /> :
          icon ?? <Label style={{ textAlign: "center", flexShrink: 1 }} variant="label" tone={secondary ? "accent" : "onAction"}>{label}</Label>}
      </Pressable>
    </Animated.View>
  );
}

export function IconButton(props: Omit<Action, "secondary"> & { icon: ReactNode }) {
  return <Button {...props} secondary />;
}

export function Field({ label, error, prefix, style, onFocus, onBlur, ...props }: TextInputProps & {
  label: string; error?: string; prefix?:ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  const c = useColors();
  const body = useType("body");
  const surface=glass(c,"control");
  return (
    <View style={{ gap: space.sm }}>
      <View style={{flexDirection:"row",gap:space.sm,alignItems:"center"}}>{prefix}<Label variant="label">{label}</Label></View>
      <InputGesture><TextInput
        accessibilityLabel={label} accessibilityHint={error} placeholderTextColor={c.muted}
        selectionColor={c.accent} {...props}
        onFocus={event => { setFocused(true); onFocus?.(event); }}
        onBlur={event => { setFocused(false); onBlur?.(event); }}
        style={[body, { minHeight: 48, color: c.ink, padding: space.md,
          ...surface, borderTopColor: error ? c.expense : focused ? c.accent : surface.borderTopColor,
          borderColor: error ? c.expense : focused ? c.accent : surface.borderColor }, style]}
      /></InputGesture>
      {error && <Label accessibilityRole="alert" variant="caption" tone="expense">{error}</Label>}
    </View>
  );
}

function SegmentHighlight({frame}:{frame:Frame}) {
  const c=useColors();
  const {reduced}=useMotionPolicy();
  const bounds=useSharedValue(frame);
  React.useLayoutEffect(()=>{
    bounds.value=reduced ? frame : withTiming(frame,{duration:motion.standard});
  },[bounds,frame,reduced]);
  const style=useAnimatedStyle(()=>({
    width:bounds.value.width,height:bounds.value.height,
    transform:[{translateX:bounds.value.x},{translateY:bounds.value.y}],
  }));
  return <Animated.View testID="segment-highlight" pointerEvents="none"
    style={[glass(c,"selection"),{position:"absolute",left:0,top:0},style]} />;
}

export function Segments<T extends string>({ options, value, onChange }: {
  options: readonly T[]; value: T; onChange: (option: T) => void;
}) {
  const c = useColors();
  const { stacked } = useLayout();
  const [frames,record]=useState<Record<string,Frame>>({});
  const active=frames[value];
  const tick = useSelection();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: stacked ? "column" : "row",
      flexWrap: "wrap", padding: space.xs, ...glass(c,"control") }}>
      {active && <SegmentHighlight frame={active} />}
      {options.map(option => {
        const selected = value === option;
        return (
          <Pressable onLayout={event=>{
            const frame=event.nativeEvent.layout;
            record(old=>dockFrame(old,option,frame));
          }} key={option} accessibilityRole="radio" accessibilityState={{ checked: selected }}
            onPress={() => { if (!selected) { tick(); onChange(option); } }}
            style={({ pressed }) => ({ flexGrow: 1, minHeight: 48, paddingHorizontal: space.md,
              justifyContent: "center", alignItems: "center", borderRadius: radius.sm,
              opacity:pressed ? motion.pressedOpacity : 1,
              ...(selected && !active ? glass(c,"selection") : {}) })}>
            <Label variant="label" tone={selected ? "accent" : "muted"}>{option}</Label>
          </Pressable>
        );
      })}
    </View>
  );
}
