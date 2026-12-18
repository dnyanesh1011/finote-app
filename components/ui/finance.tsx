import { LinearGradient } from "expo-linear-gradient";
import { glass, material, radius, space } from "./tokens";
import { usePreferences, useVisibility } from "@/context/preferences";
import React, { memo, ReactNode } from "react";
import { useSelection } from "./motion";
import { Reveal } from "./surfaces";
import { Pressable, View } from "react-native";
import { scopedAmount, amountText, balanceType, MoneyProps } from "./amount";
import { Label, useColors, useLayout } from "./theme";

function useFormattedAmount(amount: MoneyProps) {
  const { hidden } = useVisibility();
  const locale = usePreferences()?.locale;
  return hidden ? "Hidden" : amountText(amount, locale);
}

export function Money({ large, compact, ...props }: MoneyProps & { large?: boolean; compact?:boolean }) {
  const text = useFormattedAmount(props);
  const { contentWidth, stacked, fontScale } = useLayout();
  const available = contentWidth - 2 * (stacked ? space.lg : space.xl);
  return (
    <Label variant={large ? compact ? "heading" : "financial" : "primary"} tone={props.direction ?? "ink"}
      accessibilityLabel={props.direction ? props.direction + " " + text : text}
      style={[{ fontVariant: ["tabular-nums"], maxWidth: "100%" }, large && !compact && balanceType(text, available, fontScale)]}>
      {props.direction ? scopedAmount(text,props.currency) : text}
    </Label>
  );
}

export function FinancialCard({ wallet, title, children, hidden, action, ...amount }: React.PropsWithChildren<MoneyProps & {
  wallet?:boolean; title: string; hidden?: boolean; action?: ReactNode;
}>) {
  const c = useColors();
  const { stacked } = useLayout();
  return (
    <View style={{ ...glass(c,wallet ? "panel" : "financial"), padding:c.previous && !stacked ? space.xl : space.lg, borderRadius: radius.lg, gap:c.previous ? space.md : space.sm, overflow:"hidden" }}>
      {!c.previous && !wallet && <LinearGradient pointerEvents="none" colors={material(c).financial} start={{x:0,y:0}} end={{x:1,y:0.85}}
        style={{position:"absolute",left:0,right:0,top:0,bottom:0}} />}
      {wallet && !c.previous && <View style={{position:"absolute",top:20,bottom:20,left:0,width:4,backgroundColor:c.accent}} />}
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Label tone="muted" variant="label" style={{ flex: 1 }}>{title}{!wallet && !c.previous ? " / All time" : ""}</Label>
        {action}
      </View>
      <View style={{ minWidth: 0, alignSelf: "stretch" }}>
        {hidden ? <Label variant={stacked ? "heading" : "display"} accessibilityLabel="Balance hidden">••••••</Label> : <Reveal><Money large compact={wallet && !c.previous} {...amount} /></Reveal>}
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
  const tick = useSelection();
  const { stacked } = useLayout();
  return (
    <Pressable onPress={() => { tick(); onPress(); }} accessibilityRole="button"
      accessibilityLabel={[title, detail, amount.direction, text].join(", ")}
      style={({ pressed }) => ({ backgroundColor: pressed ? c.raised : c.surface, opacity: pressed ? 0.88 : 1,
        paddingHorizontal: space.md, paddingVertical:c.previous ? space.lg : space.sm, borderRadius: radius.md, flexDirection: "row", gap: space.md, alignItems: "center" })}>
      <View style={{ padding: space.sm, borderRadius: radius.pill, backgroundColor: c.raised }}>{icon}</View>
      <View style={{ flex: 1, gap: space.sm, flexDirection: stacked ? "column" : "row",
        flexWrap: "wrap", alignItems: stacked ? "flex-start" : "center" }}>
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 100 }}>
          <Label variant="primary">{title}</Label>
          <Label variant="supporting" tone="muted">{detail}</Label>
        </View>
        <Label variant="label" tone={amount.direction} style={{ fontVariant: ["tabular-nums"], maxWidth: "100%" }}>
          {text}
        </Label>
      </View>
    </Pressable>
  );
});
