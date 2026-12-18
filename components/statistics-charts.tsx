import { glass, chartColors, radius, space, themes } from "./ui/tokens";
import React, { memo, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { expenseCategories } from "@/constants/data";
import { usePreferences, useVisibility } from "@/context/preferences";
import { Bucket, portions, ReportData, savingsLabel, yearMonths } from "@/utils/chart-series";
import type { Activity } from "@/utils/dashboard";
import type { ReportingPeriod } from "@/utils/reporting-date";
import { FlowPlot } from "./flow-plot";
import { amountText } from "./ui/amount";
import { Money } from "./ui/finance";
import { useSelection } from "./ui/motion";
import { Reveal } from "./ui/surfaces";
import { Label, useColors, useLayout } from "./ui/theme";

function Panel({ children }: React.PropsWithChildren) {
  const c = useColors();
  return <View style={{ ...glass(c), borderRadius: radius.lg, padding: c.previous ? space.lg : space.md, gap: c.previous ? space.md : space.sm }}>
    {children}
  </View>;
}

function Dot({ color }: { color: string }) {
  return <View style={{ backgroundColor: color, width: 14, height: 7, borderRadius: radius.pill }} />;
}

type Props = { result: ReportData; items: Activity[]; currency: string; period: ReportingPeriod };

export const AnalyticsPanels = memo(function AnalyticsPanels(props: Props) {
  const { hidden } = useVisibility();
  const { stacked } = useLayout();
  const { result, currency } = props;
  const c=useColors();
  if (hidden) return <Panel><Label>Financial amounts and charts are hidden in Settings.</Label></Panel>;
  return <Reveal style={{ gap: space.md }}>
    <View style={c.previous ? {...glass(c),padding:space.lg,gap:space.md} : {gap:space.sm,padding:space.sm}}>
      <View style={{flexDirection:"row",alignItems:"center",gap:space.sm,flexWrap:"wrap",justifyContent:"space-between"}}>
        <Label tone="muted" variant="label">Net cash flow</Label>
        <Money large compact={!c.previous} minor={result.net} currency={currency} />
      </View>
      <View style={{ flexDirection: stacked ? "column" : "row", flexWrap: "wrap", gap: space.md }}>
        {(["income", "expense"] as const).map(direction =>
          <View key={direction} style={{ flexGrow: 1, flexShrink: 1, gap: space.xs }}>
            <Label variant="caption" tone="muted">{direction === "income" ? "Income" : "Expenses"}</Label>
            <Money direction={direction} currency={currency} minor={result[direction]} />
          </View>)}
      </View>
    </View>
    <Timeline {...props} />
    <Breakdown result={result} currency={currency} />
    <Savings result={result} />
  </Reveal>;
});

function Timeline({ result, items, currency, period }: Props) {
  const activeYear = result.buckets[0].key;
  const buckets = useMemo(() => period === "yearly" ? yearMonths(items, activeYear) : result.buckets,
    [items, result, activeYear, period]);
  return <Panel>
    {period === "yearly" && <Label variant="caption" tone="muted">Monthly detail for {activeYear}</Label>}
    <FlowCharts key={activeYear} buckets={buckets} currency={currency} />
  </Panel>;
}

function FlowCharts({ buckets, currency }: { buckets: Bucket[]; currency: string }) {
  const locale = usePreferences()?.locale;
  const c = useColors();
  const tick = useSelection();
  const [key, change] = useState("");
  const points = useMemo(() => buckets.map(b => {
    const net = b.incomeMinorUnits - b.expenseMinorUnits;
    const format = (minor: number) => amountText({ currency, minor }, locale);
    return { ...b, net, title: b.key.length === 10 ? b.label + " " + b.key : b.label,
      incomeText: format(b.incomeMinorUnits), expenseText: format(b.expenseMinorUnits), netText: format(net) };
  }), [buckets, currency, locale]);
  const index = points.findIndex(p => p.key === key);
  const selected = index >= 0 ? index : points.reduce((last, p, i) =>
    p.incomeMinorUnits || p.expenseMinorUnits ? i : last, points.length - 1);
  const active = points[selected];
  function select(i: number) {
    if (i !== selected && points[i]) { change(points[i].key); tick(); }
  }
  const plot = { points, selected, select, locale: !locale || locale === "currency"
    ? currency === "INR" ? "en-IN" : "en-US" : locale };
  const step = (by: number) => {
    const disabled = !points[selected + by];
    return <Pressable accessibilityRole="button" accessibilityLabel={by < 0 ? "Previous interval" : "Next interval"}
      disabled={disabled} accessibilityState={{ disabled }} onPress={() => select(selected + by)}
      style={({ pressed }) => ({ width: 48, minHeight: 48, borderRadius: radius.md, opacity: disabled ? 0.35 : 1,
        backgroundColor: pressed ? c.outline : c.raised, alignItems: "center", justifyContent: "center" })}>
      <Label variant="heading">{by < 0 ? "\u2039" : "\u203a"}</Label>
    </Pressable>;
  };
  return <>
    <Label accessibilityRole="header" variant="section">Income vs expenses / {currency}</Label>
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, flexWrap: "wrap" }}>
      <Dot color={c.income} /><Label variant="caption">Income</Label>
      <Dot color={c.expense} /><Label variant="caption">Expenses</Label>
    </View>
    <FlowPlot {...plot} />
    <View style={{ flexDirection: "row", gap: space.sm, alignItems: "center" }}>
      {step(-1)}
      <View style={{ flex: 1 }}>
        <Reveal key={active.key} accessibilityLiveRegion="polite" style={{ alignItems: "center", gap: space.xs }}>
          <Label variant="label">{active.title}</Label>
          <Label variant="caption" tone="income">Income {active.incomeText}</Label>
          <Label variant="caption" tone="expense">Expenses {active.expenseText}</Label>
        </Reveal>
      </View>
      {step(1)}
    </View>
    <View style={{ borderTopWidth: 1, borderColor: c.raised, paddingTop: space.md, gap: space.xs }}>
      <Label accessibilityRole="header" variant="section">Net cash flow trend / {currency}</Label>
      <Label tone="muted" variant="caption">Income less expenses per interval</Label>
    </View>
    <FlowPlot {...plot} trend />
    <Label variant="label" accessibilityLiveRegion="polite" tone={active.net < 0 ? "expense" : "accent"}>
      {active.title + "  /  " + active.netText}
    </Label>
  </>;
}

function Breakdown({ result, currency }: Pick<Props, "result" | "currency">) {
  const c = useColors();
  const locale = usePreferences()?.locale;
  const { contentWidth } = useLayout();
  const size = Math.max(1, Math.min(196, contentWidth - space.lg * 2));
  const tick = useSelection();
  const [key, select] = useState("");
  const rows = useMemo(() => {
    const palette = [c.accent, c.income, c.expense, ...chartColors[c === themes.light ? "light" : "dark"]];
    return portions(result).map((p, i) => ({
      ...p, color: palette[i % palette.length],
      title: Object.prototype.hasOwnProperty.call(expenseCategories, p.key) ? expenseCategories[p.key].label : p.key,
      text: amountText({ minor: p.minor, currency }, locale),
    }));
  }, [c, result, currency, locale]);
  const active = rows.find(r => r.key === key) ?? rows[0];
  const choose = (next: string) => { if (next !== active.key) { select(next); tick(); } };
  const perimeter = 2 * Math.PI * 83;
  const total = amountText({ minor: result.expense, currency }, locale);
  return <Panel>
    <Label accessibilityRole="header" variant="section">Spending by category</Label>
    {!active ? <Label tone="muted">No spending in this period.</Label> : <>
      <Pressable accessible={false} style={{ alignSelf: "center", width: size, height: size }}
        onPress={({ nativeEvent: { locationX, locationY } }) => {
          const x = locationX / size - 0.5, y = locationY / size - 0.5;
          if (Math.hypot(x, y) < 0.33) return;
          const angle = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1;
          const hit = rows.find(r => angle >= r.start && angle < r.start + r.fraction);
          if (hit) choose(hit.key);
        }}>
        <Svg width={size} height={size} viewBox="0 0 200 200" pointerEvents="none" accessible={false}>
          {rows.map(r => <Circle key={r.key} cx={100} cy={100} r={83} fill="none"
            stroke={r.color} strokeWidth={active === r ? 26 : 18}
            strokeDasharray={[perimeter * r.fraction, perimeter]} rotation={360 * r.start - 90} origin="100,100" />)}
        </Svg>
        <View pointerEvents="none" style={{ position: "absolute", left: "17%", width: "66%", top: "30%",
          height: "40%", justifyContent: "center", alignItems: "center" }}>
          <Label variant="caption" tone="muted" numberOfLines={1} adjustsFontSizeToFit>Expenses</Label>
          <Label variant="label" numberOfLines={1} adjustsFontSizeToFit>{total}</Label>
        </View>
      </Pressable>
      <Reveal key={active.key}>
      <Label variant="caption" accessibilityLiveRegion="polite" accessibilityLabel={"Total expenses " + total + ", " + active.title + ", " + active.percent + ", " + active.text}
        style={{ textAlign: "center" }}>
        {active.title + " / " + active.percent + " / " + active.text}
      </Label>
      </Reveal>
      <View style={{ gap: space.xs }}>
        {rows.map(r => <Pressable key={r.key} accessibilityRole="button" accessibilityState={{ selected: active === r }}
          accessibilityLabel={r.title + ", " + r.percent + ", " + r.text} onPress={() => choose(r.key)}
          style={({ pressed }) => ({ minHeight: 48, padding: space.sm, borderRadius: radius.sm, gap: space.sm,
            flexDirection: "row", flexWrap: "wrap", alignItems: "center",
            backgroundColor: active === r || pressed ? c.raised : c.surface })}>
          <Dot color={r.color} />
          <Label variant="body" style={{ flexGrow: 1, flexShrink: 1 }}>{r.title}</Label>
          <Label variant="caption" tone="muted">{r.percent}</Label>
          <Label variant="label" style={{ flexShrink: 1 }}>{r.text}</Label>
        </Pressable>)}
      </View>
    </>}
  </Panel>;
}

function Savings({ result }: { result: ReportData }) {
  const c = useColors();
  const { income, net } = result;
  const rate = savingsLabel(result);
  const width: `${number}%` = `${income && net > 0 ? net / income * 100 : 0}%`;
  return <Panel>
    <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
      <Label accessibilityRole="header" variant="label" style={{ flexGrow: 1 }}>Savings rate</Label>
      <Label variant="label" tone={!income ? "muted" : net < 0 ? "expense" : "income"}>{rate}</Label>
    </View>
    {!income || net < 0 ? <Label variant="caption" tone="muted">{!income ?
      "No income in this period." : "Expenses exceeded income."}</Label> :
      <View style={{ height: 8, borderRadius: radius.pill, backgroundColor: c.raised, overflow: "hidden" }}>
        <View style={{ height: "100%", backgroundColor: c.income, width }} />
      </View>}
  </Panel>;
}
