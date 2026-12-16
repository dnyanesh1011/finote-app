import { useAppearance, useVisibility, usePreferences } from "@/context/preferences";
import React, { memo, useMemo, useState } from "react";
import { View } from "react-native";
import Animated from "react-native-reanimated";
import { Activity, ActivityRow } from "@/utils/dashboard";
import { Feed, partition, report, Wallet, walletCurrency } from "@/utils/analytics";
import { formatUtcCalendarDate, getUtcReportingRange, ReportingPeriod } from "@/utils/reporting-date";
import { expenseCategories } from "@/constants/data";
import { Ledger, Pending, Picker, section, Tile, Title } from "./ledger";
import { amountText } from "./ui/amount";
import { Segments } from "./ui/controls";
import { Money } from "./ui/finance";
import { enter, reflow } from "./ui/motion";
import { EmptyState, ErrorState, Screen } from "./ui/surfaces";
import { Label, ThemeProvider, useColors } from "./ui/theme";
import { radius, Scheme, space } from "./ui/tokens";

const periods = ["Weekly", "Monthly", "Yearly"] as const;
const none: Activity[] = [];
type Result = NonNullable<ReturnType<typeof report>>;
type Props = {
  wallets: Feed<Wallet>; transactions: Feed<Activity>; now: Date;
  period: ReportingPeriod; change: (period: ReportingPeriod) => void;
  edit: (row: ActivityRow) => void;
};

export function Statistics(props: Props) {
  const { scheme, change: toggle } = useAppearance();
  return <ThemeProvider scheme={scheme}>
    <Content {...props} scheme={scheme} toggle={toggle} />
  </ThemeProvider>;
}

function Content({ wallets, transactions, now, period, change, edit, scheme, toggle }: Props & {
  scheme: Scheme; toggle: (scheme: Scheme) => void;
}) {
  const [choice, choose] = useState("");
  const [walletId, select] = useState("");
  const { groups, excluded } = useMemo(() =>
    partition(transactions.data, wallets.data, period, now), [transactions.data, wallets.data, period, now]);
  const currencies = [...groups.keys()].sort();
  const currency = choice || currencies[0];
  const group = groups.get(currency) ?? none;
  const options = useMemo(() => [{ id: "", name: "All wallets" },
    ...wallets.data.filter(w => walletCurrency(w) === currency)], [wallets.data, currency]);
  const items = useMemo(() => walletId ? group.filter(t => t.walletId === walletId) : group, [group, walletId]);
  const result = useMemo(() => items.length ? report(items, period, now) : null, [items, period, now]);
  const ready = !wallets.error && !transactions.error && !wallets.loading && !transactions.loading;
  const range = getUtcReportingRange(period, now);
  const first = result?.start ?? (period === "yearly" ? null : range.start.toISOString().slice(0, 10));
  const last = new Date(range.endExclusive.getTime() - 1);
  const dates = (first ? formatUtcCalendarDate(new Date(first + "T00:00:00Z")) : "First year") +
    " – " + formatUtcCalendarDate(last) + " · UTC";
  const header = <View style={section}>
    <Title title="Statistics" scheme={scheme} change={toggle} />
    <Segments options={periods} value={periods.find(p => p.toLowerCase() === period)!}
      onChange={label => {
        const next = label.toLowerCase() as ReportingPeriod;
        if (next !== period) { choose(""); select(""); change(next); }
      }} />
    <Label variant="caption" tone="muted">{dates}</Label>
    <Pending feed={wallets} label="wallets" />
    <Pending feed={transactions} label="transactions" />
    {ready && <>
      {!!excluded && <Label tone="muted">{excluded} excluded · Unconfirmed or unmatched records</Label>}
      {(currencies.length > 1 || (choice && !groups.has(choice))) &&
        <Picker label="Currency" value={choice || currency}
          options={currencies.map(code => ({ id: code, name: code }))}
          onChange={code => { choose(code); select(""); }} />}
      {currency && <Picker label="Wallet" value={walletId} options={options} onChange={select} />}
      {!items.length ? <EmptyState title="No confirmed activity" hint="Try another period or wallet." /> :
        !result ? <ErrorState message="These totals cannot be calculated safely." retry={transactions.retry} /> :
        <>
          <Report key={JSON.stringify([period, currency, walletId])} result={result} currency={currency} />
          <Label variant="heading" accessibilityRole="header">Transactions · UTC</Label>
        </>}
    </>}
  </View>;
  return <Screen><Ledger header={header} items={ready && result ? items : none} edit={edit} empty={false} /></Screen>;
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const c = useColors();
  return <View accessible={false} style={{ backgroundColor: c.raised, height: 7,
    borderRadius: radius.pill, overflow: "hidden" }}>
    <View style={{ backgroundColor: color, height: "100%", borderRadius: radius.pill,
      width: max ? `${value / max * 100}%` : "0%" }} />
  </View>;
}

const Report = memo(function Report({ result, currency }: { result: Result; currency: string }) {
  const { hidden } = useVisibility();
  const locale = usePreferences()?.locale;
  const { income, expense, net, savings, categories, buckets } = result;
  const c = useColors();
  const [selected, select] = useState("");
  const active = buckets.find(b => b.key === selected) ?? buckets[buckets.length - 1];
  const max = buckets.reduce((m, b) => Math.max(m, b.incomeMinorUnits, b.expenseMinorUnits), 0);
  const panel = { backgroundColor: c.surface, padding: space.lg, gap: space.md, borderRadius: radius.lg };
  const amount = (minor: number) => amountText({ currency, minor }, locale);
  if (hidden) return <View style={panel}><Label>Financial amounts and charts are hidden in Settings.</Label></View>;
  return <Animated.View entering={enter} layout={reflow} style={{ gap: space.lg }}>
    <View style={panel}>
      <Label tone="muted" variant="label">Net cash flow</Label>
      <Money large minor={net} currency={currency} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.lg }}>
        <View style={{ flexGrow: 1, flexShrink: 1 }}><Label variant="caption">Income</Label>
          <Money direction="income" minor={income} currency={currency} /></View>
        <View style={{ flexGrow: 1, flexShrink: 1 }}><Label variant="caption">Expenses</Label>
          <Money direction="expense" minor={expense} currency={currency} /></View>
      </View>
      <Label variant="caption" tone="muted">{savings ? "Savings rate · " + savings :
        income === 0 ? "No income · Savings rate unavailable" : "Expenses exceeded income"}</Label>
    </View>
    <Label variant="heading" accessibilityRole="header">Cash flow</Label>
    <Label variant="caption" tone="muted">Income above · Expenses below · UTC</Label>
    <Label variant="caption">Scale · 0 to {amount(max)}</Label>
    <View style={{ gap: space.xs }}>
      {buckets.map(b => {
        const title = b.key.length === 10 ? b.label + " · " + b.key : b.label;
        return <Tile key={b.key} selected={active.key === b.key} onPress={() => select(b.key)}
          label={title + ", income " + amount(b.incomeMinorUnits) + ", expenses " + amount(b.expenseMinorUnits)}>
          <Label variant="caption" tone={active.key === b.key ? "accent" : "muted"}>{title}</Label>
          <Bar value={b.incomeMinorUnits} max={max} color={c.income} />
          <Bar value={b.expenseMinorUnits} max={max} color={c.expense} />
          {active.key === b.key && <Animated.View key={b.key} entering={enter}>
            <Label variant="caption" tone="income">Income · {amount(b.incomeMinorUnits)}</Label>
            <Label variant="caption" tone="expense">Expenses · {amount(b.expenseMinorUnits)}</Label>
          </Animated.View>}
        </Tile>;
      })}
    </View>
    <Label variant="heading" accessibilityRole="header">Spending by category</Label>
    <View style={panel}>
      {!expense && <Label tone="muted">No spending in this period.</Label>}
      {categories.map(([key, value]) => {
        const title = Object.prototype.hasOwnProperty.call(expenseCategories, key) ? expenseCategories[key].label : key;
        return <View key={key} accessible accessibilityLabel={title + ", " + amount(value)} style={{ gap: space.sm }}>
          <Label variant="label">{title}</Label>
          <Label variant="caption" tone="muted">{amount(value)}</Label>
          <Bar value={value} max={expense} color={c.accent} />
        </View>;
      })}
    </View>
  </Animated.View>;
});
