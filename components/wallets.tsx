import { useTabPadding } from "./ui/tab-clearance";
import { glass, Scheme, space, radius } from "./ui/tokens";
import { reviewHelp } from "@/utils/feedback";
import { useVisibility, usePreferences } from "@/context/preferences";
import React, { memo, useCallback, useMemo } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { FlashList } from "@shopify/flash-list";
import { CaretRight, Eye, EyeSlash, Wallet as WalletIcon } from "phosphor-react-native";
import { Feed, historyFor, Wallet, walletCurrency } from "@/utils/analytics";
import { Activity, ActivityRow, walletSummary } from "@/utils/dashboard";
import { isCloudinarySecureUrl } from "@/utils/money";
import { amountText } from "./ui/amount";
import { Button, IconButton } from "./ui/controls";
import { FinancialCard, Money } from "./ui/finance";
import { EmptyState, ErrorState, Screen } from "./ui/surfaces";
import { Label, useColors, useLayout } from "./ui/theme";
import { inset, Ledger, Pending, section, Tile, Title } from "./ledger";

type Props = {
  review?: React.ReactNode;
  wallets: Feed<Wallet>; history: Feed<Activity>; selected?: Wallet;
  select: (id: string) => void; edit: (item: ActivityRow) => void;
  form: (scheme: Scheme, id?: string) => void;
};

const Card = memo(function Card({ wallet, hidden, select }: {
  wallet: Wallet; hidden: boolean; select: Props["select"];
}) {
  const c = useColors();
  const currency = walletCurrency(wallet);
  const image = typeof wallet.image === "string" && isCloudinarySecureUrl(wallet.image);
  const locale = usePreferences()?.locale;
  const balance = hidden ? "Hidden" : currency ?
    amountText({ minor: wallet.amountMinorUnits!, currency }, locale) : "Currency unconfirmed";
  return <View style={{ marginBottom: space.sm }}>
    <Tile label={wallet.name + ", " + balance + ", view history"} onPress={() => select(wallet.id)}>
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
        {image ? <Image recyclingKey={wallet.id} source={wallet.image} style={{ width: 44, height: 44, borderRadius: radius.md }} /> :
          <View style={{ padding: space.md, borderRadius: radius.md, backgroundColor: c.accent+"1A" }}>
            <WalletIcon size={22} color={c.accent} />
          </View>}
        <View style={{ flex: 1, gap: space.xs }}>
          <Label variant="label">{wallet.name}</Label>
          <Label variant="section" style={{ fontVariant: ["tabular-nums"] }}>{balance}</Label>
        </View>
        <CaretRight color={c.muted} size={18} />
      </View>
    </Tile>
  </View>;
});

const walletKey = (wallet: Wallet) => wallet.id;
export function Wallets(props: Props) {
  return <Content {...props} scheme={usePreferences()?.scheme ?? "dark"} />;
}

function Content({ review, wallets, history, selected, select, form, edit, scheme }:
  Props & { scheme: Scheme }) {
  const { hidden, setHidden: hide } = useVisibility();
  const c = useColors();
  const { stacked } = useLayout();
  const quarantined = selected && !walletCurrency(selected);
  const summary = useMemo(() => walletSummary(selected ? [selected] : wallets.data), [selected, wallets.data]);
  const items = useMemo(() => selected ? historyFor(history.data, selected) : [], [history.data, selected]);
  const render = useCallback(({ item }: { item: Wallet }) =>
    <Card wallet={item} hidden={hidden} select={select} />, [hidden, select]);
  const Visibility = hidden ? Eye : EyeSlash;
  const ready = !wallets.loading && !wallets.error;
  const clearance=useTabPadding();
  const header = <View style={[section, quarantined && { gap: space.md }]}>
    <Title title={selected?.name ?? "Wallets"} action={ready && !selected && <Button label="New wallet" onPress={()=>form(scheme)} />} />
    {selected && <Button secondary label="All wallets" onPress={() => select("")} />}
    <Pending label="wallets" feed={wallets} />
    {ready && (wallets.cached || (selected && history.cached)) &&
      <Label accessibilityLiveRegion="polite" tone="muted">Saved or pending data. Balances and history may be out of date until synced.</Label>}
    {selected && history.disconnected && <Button secondary label="Reconnect history" onPress={history.retry} />}
    {ready && <>
      {!summary && <ErrorState message="Totals are unavailable." retry={wallets.retry} />}
      {!!summary?.excluded && !selected && <Label tone="muted">Unconfirmed wallets are excluded from totals.</Label>}
      {quarantined ? <View style={{ ...glass(c), borderRadius: radius.lg, padding: space.lg, gap: space.md }}>
        <Label variant="caption" tone="accent">Currency unconfirmed</Label>
        <Label variant="section" accessibilityRole="header">Balance unavailable</Label>
        <Label tone="muted">{reviewHelp.blocked}</Label>
        {hidden ? <Button secondary label="Show balances to review history" onPress={() => hide(false)} /> : review}
      </View> : selected && !hidden && review}
      {summary?.totals.map(({ currency, balance, income, expense }, index) =>
        <FinancialCard wallet key={currency} title={selected ? "Wallet balance" : "Confirmed total"}
          minor={balance} currency={currency} hidden={hidden}
          action={!index && <IconButton label={hidden ? "Show balances" : "Hide balances"}
            icon={<Visibility size={22} color={c.accent} />} onPress={() => hide(!hidden)} />}>
          <Label variant="caption" tone="muted">All time</Label>
          {!hidden && <View style={{ flexDirection: stacked ? "column" : "row", flexWrap: "wrap", gap: space.md }}>
            <View style={{ flexGrow: 1, flexShrink: 1 }}><Label variant="caption">Income</Label>
              <Money direction="income" currency={currency} minor={income} /></View>
            <View style={{ flexGrow: 1, flexShrink: 1 }}><Label variant="caption">Expenses</Label>
              <Money direction="expense" currency={currency} minor={expense} /></View>
          </View>}
        </FinancialCard>)}
      {selected && <Button secondary label="Edit wallet" onPress={()=>form(scheme,selected.id)} />}
      {!!wallets.data.length && <Label accessibilityRole="header" variant="section">
        {selected ? "History · UTC" : "My wallets"}</Label>}
      {selected && <Pending label="wallet history" feed={history} />}
    </>}
  </View>;
  return <Screen>{selected ?
    <Ledger items={items} edit={edit} header={header} empty={ready && !history.loading && !history.error && !history.cached} /> :
    <FlashList showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} data={wallets.data} keyExtractor={walletKey} renderItem={render} extraData={hidden}
      contentContainerStyle={{...inset,...clearance}} ListHeaderComponent={header}
      ListEmptyComponent={ready && !wallets.cached ? <EmptyState title="Your first wallet" hint="Choose a currency to start tracking money." /> : null} />}
  </Screen>;
}
