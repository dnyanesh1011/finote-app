import { usePreferences, useVisibility } from "@/context/preferences";
import React, { memo, ReactNode } from "react";
import { Reveal } from "./surfaces";
import { Pressable, View } from "react-native";
import { amountText, MoneyProps } from "./amount";
import { Label, useColors, useLayout } from "./theme";
import { radius, space } from "./tokens";

function useFormattedAmount(amount: MoneyProps) {
  const { hidden } = useVisibility();
  const locale = usePreferences()?.locale;
  return hidden ? "Hidden" : amountText(amount, locale);
}

export function Money({ large, ...props }: MoneyProps & { large?: boolean }) {
  const text = useFormattedAmount(props);
  return (
    <Label variant={large ? "display" : "label"} tone={props.direction ?? "ink"}
      accessibilityLabel={props.direction ? props.direction + " " + text : text}
      style={{ fontVariant: ["tabular-nums"], flexShrink: 1 }}>
      {text}
    </Label>
  );
}

export function FinancialCard({ title, children, hidden, action, ...amount }: React.PropsWithChildren<MoneyProps & {
  title: string; hidden?: boolean; action?: ReactNode;
}>) {
  const c = useColors();
  return (
    <View style={{ backgroundColor: c.surface, padding: space.xl, borderRadius: radius.lg, gap: space.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Label tone="muted" variant="label" style={{ flex: 1 }}>{title}</Label>
        {action}
      </View>
      <View>
        {hidden ? <Label variant="display" accessibilityLabel="Balance hidden">••••••</Label> : <Reveal><Money large {...amount} /></Reveal>}
      </View>
      {children}
    </View>
  );
}

export const TransactionRow = memo(function TransactionRow({ title, detail, icon, onPress, ...amount }:
  MoneyProps & { direction: "income" | "expense"; title: string; detail: string;
    icon: ReactNode; onPress: () => void }) {
  const c = useColors();
  const text = useFormattedAmount(amount);
  const { stacked } = useLayout();
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={[title, detail, amount.direction, text].join(", ")}
      style={({ pressed }) => ({ backgroundColor: pressed ? c.raised : c.surface,
        padding: space.lg, borderRadius: radius.md, flexDirection: "row", gap: space.md, alignItems: "center" })}>
      <View style={{ padding: space.md, borderRadius: radius.pill, backgroundColor: c.raised }}>{icon}</View>
      <View style={{ flex: 1, gap: space.sm, flexDirection: stacked ? "column" : "row",
        flexWrap: "wrap", alignItems: stacked ? "flex-start" : "center" }}>
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 100 }}>
          <Label variant="label">{title}</Label>
          <Label variant="caption" tone="muted">{detail}</Label>
        </View>
        <Label variant="label" tone={amount.direction} style={{ fontVariant: ["tabular-nums"], flexShrink: 1 }}>
          {text}
        </Label>
      </View>
    </Pressable>
  );
});
