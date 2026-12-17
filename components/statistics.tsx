import { useAppearance } from "@/context/preferences";
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { Activity, ActivityRow } from "@/utils/dashboard";
import { activityYear, Feed, partition, report, Wallet, walletCurrency } from "@/utils/analytics";
import { formatUtcCalendarDate, getUtcReportingRange, ReportingPeriod } from "@/utils/reporting-date";
import { AnalyticsPanels } from "./statistics-charts";
import { Ledger, Pending, Picker, section, Title } from "./ledger";
import { Segments } from "./ui/controls";
import { EmptyState, ErrorState, Screen } from "./ui/surfaces";
import { Label, ThemeProvider } from "./ui/theme";
import { Scheme, space } from "./ui/tokens";

const periods = ["Weekly", "Monthly", "Yearly"] as const;
const none: Activity[] = [];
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
  const [year, setYear] = useState("");
  const filtered = useMemo(() => walletId ? group.filter(t => t.walletId === walletId) : group, [group, walletId]);
  const years = useMemo(() => period === "yearly"
    ? [...new Set(filtered.map(activityYear))].sort((a, b) => Number(b) - Number(a)) : [], [filtered, period]);
  const activeYear = years.includes(year) ? year : years[0];
  const items = useMemo(() => activeYear ? filtered.filter(t => activityYear(t) === activeYear) : filtered,
    [filtered, activeYear]);
  const anchor = useMemo(() => activeYear ? new Date(activeYear + "-12-01T00:00:00Z") : now, [activeYear, now]);
  const result = useMemo(() => items.length ? report(items, period, anchor) : null, [items, period, anchor]);
  const ready = !wallets.error && !transactions.error && !wallets.loading && !transactions.loading;
  const range = getUtcReportingRange(period, anchor);
  const first = result?.start ?? (period === "yearly" ? null : range.start.toISOString().slice(0, 10));
  const last = new Date(range.endExclusive.getTime() - 1);
  const dates = (first ? formatUtcCalendarDate(new Date(first + "T00:00:00Z")) : "First year") +
    " – " + formatUtcCalendarDate(last) + " · UTC";
  const header = <View style={[section, { gap: space.md }]}>
    <Title title="Statistics" scheme={scheme} change={toggle} />
    <Segments options={periods} value={periods.find(p => p.toLowerCase() === period)!}
      onChange={label => {
        const next = label.toLowerCase() as ReportingPeriod;
        if (next !== period) { setYear(""); choose(""); select(""); change(next); }
      }} />
    <Label variant="caption" tone="muted">{dates}</Label>
    <Pending feed={wallets} label="wallets" />
    <Pending feed={transactions} label="transactions" />
    {ready && <>
      {!!excluded && <Label tone="muted">{excluded} excluded · Unconfirmed or unmatched records</Label>}
      {(currencies.length > 1 || (choice && !groups.has(choice))) &&
        <Picker label="Currency" value={choice || currency}
          options={currencies.map(code => ({ id: code, name: code }))}
          onChange={code => { setYear(""); choose(code); select(""); }} />}
      {currency && <Picker label="Wallet" value={walletId} options={options} onChange={id => { setYear(""); select(id); }} />}
      {years.length > 1 && <Picker label="Report year" value={activeYear} onChange={setYear}
        options={years.map(id => ({ id, name: id }))} />}
      {!items.length ? <EmptyState title="No confirmed activity" hint="Try another period or wallet." /> :
        !result ? <ErrorState message="These totals cannot be calculated safely." retry={transactions.retry} /> :
        <>
          <AnalyticsPanels key={JSON.stringify([period, currency, walletId, activeYear])}
            result={result} items={items} currency={currency} period={period} />
          <Label variant="heading" accessibilityRole="header">Transactions · UTC</Label>
        </>}
    </>}
  </View>;
  return <Screen><Ledger header={header} items={ready && result ? items : none} edit={edit} empty={false} /></Screen>;
}
