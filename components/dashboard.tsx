import { useAppearance, useVisibility } from "@/context/preferences";
import React, { memo, useCallback, useMemo } from "react";
import { Pressable, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { FlashList } from "@shopify/flash-list";
import { ArrowDownLeft, ArrowUpRight, Eye, EyeSlash, MagnifyingGlass, Moon, Sun } from "phosphor-react-native";
import type { WalletType } from "@/types";
import { expenseCategories } from "@/constants/data";
import { Activity, ActivityRow, activityRows, Direction, walletSummary } from "@/utils/dashboard";
import { Button, IconButton } from "./ui/controls";
import { FinancialCard, Money, TransactionRow } from "./ui/finance";
import { Reveal, EmptyState, ErrorState, Screen, Skeleton } from "./ui/surfaces";
import { Label, ThemeProvider, useColors, useLayout } from "./ui/theme";
import { radius, Scheme, space } from "./ui/tokens";

type Feed<T> = { data: T[]; loading: boolean; error: string | null; retry: () => void };
type Props = {
  name: string;
  wallets: Feed<WalletType>;
  transactions: Feed<Activity>;
  review: () => void;
  search: () => void;
  create: (type: Direction) => void;
  edit: (row: ActivityRow) => void;
  preview?: boolean;
  onLoad?: (info: { elapsedTimeInMs: number }) => void;
};

const Summary = memo(function Summary({ data, loading, error, retry, review }: Feed<WalletType> & Pick<Props, 'review'>) {
  const { hidden, setHidden } = useVisibility();
  const { stacked } = useLayout();
  const summary = useMemo(() => walletSummary(data), [data]);
  const c = useColors();
  const Visibility = hidden ? Eye : EyeSlash;
  if (loading) return <><Skeleton label="Loading balance" /><Skeleton label="Loading totals" /></>;
  if (error || !summary?.totals.length) {
    const explanation = error ? "Wallets could not be loaded." :
      !data.length ? "Create a wallet to start tracking money." :
      !summary ? "Wallet amounts could not be verified. Review your wallets before relying on totals." :
      "No wallet has both a verified balance and a confirmed currency.";
    return <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.xl, gap: space.md }}>
      <Label variant="label" tone="muted">Total balance</Label>
      <Label accessibilityRole="header" variant="heading">Balance unavailable</Label>
      <Label accessibilityLiveRegion="polite" tone="muted">{explanation}</Label>
      <Button secondary label="Review wallets" onPress={review} />
      {!!error && <Button label="Try again" onPress={retry} />}
    </View>;
  }
  return <>
    {!!summary.excluded && <View style={{ gap: space.sm }}>
      <Label tone="muted">Partial totals only. Wallets with unconfirmed amounts or currency are excluded.</Label>
      <Button secondary label="Review wallets" onPress={review} />
    </View>}
    {summary.totals.map(({ currency, balance, income, expense }, index) => (
      <View key={currency}>
        <FinancialCard title={summary.excluded ? "Confirmed balance" : "Total balance"}
          currency={currency} minor={balance} hidden={hidden}
          action={index === 0 && <IconButton label={hidden ? "Show balances" : "Hide balances"}
            onPress={() => setHidden(!hidden)} icon={<Visibility size={22} color={c.accent} />} />}>
          <Label variant="caption" tone="muted">All time · {currency}</Label>
          {!hidden && <Reveal style={{ flexDirection: stacked ? "column" : "row", flexWrap: "wrap",
            gap: space.lg, marginTop: space.sm, borderTopWidth: 1, borderColor: c.raised, paddingTop: space.lg }}>
            <View style={{ flexGrow: 1, flexShrink: 1, gap: space.xs }}>
              <Label variant="caption" tone="muted">Income</Label>
              <Money direction="income" minor={income} currency={currency} />
            </View>
            <View style={{ flexGrow: 1, flexShrink: 1, gap: space.xs }}>
              <Label variant="caption" tone="muted">Expenses</Label>
              <Money direction="expense" minor={expense} currency={currency} />
            </View>
          </Reveal>}
        </FinancialCard>
      </View>
    ))}
  </>;
});

export const Row = memo(function Row({ edit, ...row }: ActivityRow & Pick<Props, "edit">) {
  const c = useColors();
  const income = row.type === "income";
  const category = row.category && Object.prototype.hasOwnProperty.call(expenseCategories, row.category)
    ? expenseCategories[row.category] : undefined;
  const title = income ? "Income" : category?.label ?? "Expense";
  const Icon = income ? ArrowDownLeft : category?.icon ?? ArrowUpRight;
  const valid = row.iso && row.currency && (income || row.type === "expense")
    && Number.isSafeInteger(row.minor) && (row.minor ?? 0) > 0;
  return <View style={{ gap: space.sm, paddingBottom: space.sm }}>
    {row.heading && <Label accessibilityRole="header" variant="label" tone="muted"
      style={{ marginTop: space.lg }}>{row.heading}</Label>}
    {valid ? <TransactionRow title={title} detail={row.description || "Transaction"}
      direction={income ? "income" : "expense"} currency={row.currency!} minor={row.minor!}
      icon={<Icon size={22} color={income ? c.income : c.expense} />} onPress={() => edit(row)} />
      : <Pressable disabled={!row.iso} accessibilityRole={row.iso ? "button" : "text"}
          onPress={() => edit(row)} style={{ minHeight: 48, justifyContent: "center" }}>
          <Label tone="muted">{row.description || title} · {row.currency ? "Details unavailable" : "Currency unconfirmed"}</Label>
        </Pressable>}
  </View>;
});

const keyFor = (row: ActivityRow) => row.id;

function Timeline({ name, wallets, transactions, create, search, review, edit, scheme, toggle, preview, onLoad }:
  Props & { scheme: Scheme; toggle: () => void }) {
  const c = useColors();
  const { stacked } = useLayout();
  const ThemeIcon = scheme === "dark" ? Sun : Moon;
  const rows = useMemo(() => activityRows(transactions.data), [transactions.data]);
  const renderItem = useCallback(({ item }: { item: ActivityRow }) =>
    <Row {...item} edit={edit} />, [edit]);
  const header = useMemo(() => (
    <View style={{ gap: space.lg, paddingTop: space.lg }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Label variant="caption" tone="accent">{preview ? "FINOTE  /  SAMPLE" : "FINOTE"}</Label>
          <Label variant="heading" accessibilityRole="header">{name ? "Hi, " + name : "Welcome"}</Label>
        </View>
        <IconButton label={scheme === "dark" ? "Use light theme" : "Use dark theme"}
          icon={<ThemeIcon color={c.ink} size={21} />} onPress={toggle} />
        <IconButton label="Search transactions" icon={<MagnifyingGlass color={c.ink} size={22} />} onPress={search} />
      </View>
      <Summary {...wallets} review={review} />
      <View style={{ flexDirection: stacked ? "column" : "row", flexWrap: "wrap", gap: space.md }}>
        <View style={{ flexGrow: 1 }}><Button label="Add income" onPress={() => create("income")} /></View>
        <View style={{ flexGrow: 1 }}><Button secondary label="Add expense" onPress={() => create("expense")} /></View>
      </View>
      <View style={{ marginTop: space.sm }}>
        <Label variant="section" accessibilityRole="header">Recent activity</Label>
        <Label tone="muted" variant="caption">{preview ? "Synthetic history" : "Latest 30 transactions"} · UTC</Label>
      </View>
    </View>
  ), [name, scheme, toggle, c, ThemeIcon, search, review, wallets, stacked, create, preview]);

  return <Screen>
    <StatusBar style={scheme === "dark" ? "light" : "dark"} />
    <FlashList data={transactions.loading || transactions.error ? [] : rows}
      keyExtractor={keyFor} renderItem={renderItem} ListHeaderComponent={header} onLoad={onLoad}
      contentContainerStyle={{ paddingBottom: space.xl }}
      ListEmptyComponent={<View style={{ marginTop: space.lg, gap: space.sm }}>
        {transactions.loading ? <><Skeleton label="Loading activity" /><Skeleton /><Skeleton /></>
          : transactions.error ? <ErrorState message="Could not load activity." retry={transactions.retry} />
          : <EmptyState title="No transactions yet" hint="Add an income or expense to see it here." />}
      </View>} />
  </Screen>;
}

export default function Dashboard(props: Props) {
  const { scheme, change } = useAppearance();
  const toggle = useCallback(() => change(scheme === "dark" ? "light" : "dark"), [scheme, change]);
  return <ThemeProvider scheme={scheme}><Timeline {...props} scheme={scheme} toggle={toggle} /></ThemeProvider>;
}
