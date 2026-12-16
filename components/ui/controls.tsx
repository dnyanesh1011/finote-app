import React, { ReactNode, useState } from "react";
import { ActivityIndicator, Pressable, TextInput, TextInputProps, View } from "react-native";
import Animated from "react-native-reanimated";
import { usePressFeedback } from "./motion";
import { Label, useColors, useLayout, useType } from "./theme";
import { radius, space } from "./tokens";

type Action = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  secondary?: boolean;
};

export function Button({ label, onPress, disabled, loading, secondary, icon }: Action & { icon?: ReactNode }) {
  const c = useColors();
  const feedback = usePressFeedback();
  const blocked = !!(disabled || loading);
  return (
    <Animated.View style={feedback.style}>
      <Pressable
        accessibilityRole="button" accessibilityLabel={label}
        accessibilityState={{ disabled: blocked, busy: !!loading }}
        disabled={blocked}
        onPressIn={() => feedback.press(true)}
        onPressOut={() => feedback.press(false)}
        onPress={() => { feedback.tick(); onPress(); }}
        style={({ pressed }) => ({
          alignItems: "center", justifyContent: "center", minHeight: 48, minWidth: 48,
          paddingHorizontal: icon ? space.sm : space.lg, paddingVertical: space.md,
          borderRadius: icon ? radius.pill : radius.md,
          backgroundColor: secondary ? c.raised : c.action,
          opacity: blocked ? 0.55 : pressed ? 0.8 : 1,
        })}
      >
        {loading ? <ActivityIndicator color={secondary ? c.ink : c.onAction} /> :
          icon ?? <Label variant="label" tone={secondary ? "ink" : "onAction"}>{label}</Label>}
      </Pressable>
    </Animated.View>
  );
}

export function IconButton(props: Omit<Action, "secondary"> & { icon: ReactNode }) {
  return <Button {...props} secondary />;
}

export function Field({ label, error, style, onFocus, onBlur, ...props }: TextInputProps & {
  label: string; error?: string;
}) {
  const [focused, setFocused] = useState(false);
  const c = useColors();
  const body = useType("body");
  return (
    <View style={{ gap: space.sm }}>
      <Label variant="label">{label}</Label>
      <TextInput
        accessibilityLabel={label} accessibilityHint={error} placeholderTextColor={c.muted}
        selectionColor={c.accent} {...props}
        onFocus={event => { setFocused(true); onFocus?.(event); }}
        onBlur={event => { setFocused(false); onBlur?.(event); }}
        style={[body, { minHeight: 52, color: c.ink, padding: space.md,
          backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1,
          borderColor: error ? c.expense : focused ? c.accent : c.outline }, style]}
      />
      {error && <Label accessibilityRole="alert" variant="caption" tone="expense">{error}</Label>}
    </View>
  );
}

export function Segments<T extends string>({ options, value, onChange }: {
  options: readonly T[]; value: T; onChange: (option: T) => void;
}) {
  const c = useColors();
  const { stacked } = useLayout();
  const { tick } = usePressFeedback();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: stacked ? "column" : "row",
      flexWrap: "wrap", borderRadius: radius.md, padding: space.xs, backgroundColor: c.surface }}>
      {options.map(option => {
        const selected = value === option;
        return (
          <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: selected }}
            onPress={() => { if (!selected) { tick(); onChange(option); } }}
            style={({ pressed }) => ({ flexGrow: 1, minHeight: 48, paddingHorizontal: space.md,
              justifyContent: "center", alignItems: "center", borderRadius: radius.sm,
              backgroundColor: selected || pressed ? c.raised : c.surface })}>
            <Label variant="label" tone={selected ? "accent" : "muted"}>{option}</Label>
          </Pressable>
        );
      })}
    </View>
  );
}
