import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import Animated from "react-native-reanimated";
import { enter } from "./ui/motion";
import { ArrowLeft } from "phosphor-react-native";
import { GetPage, LoadQuote, useQuote, useSearch } from "@/hooks/use-utilities";
import { usePreferences, useVisibility } from "@/context/preferences";
import type { ActivityRow } from "@/utils/dashboard";
import type { Wallet } from "@/utils/analytics";
import { Page } from "./account";
import { Ledger, Picker, section } from "./ledger";
import { Button, Field, IconButton } from "./ui/controls";
import { ErrorState, Header, Screen, Skeleton } from "./ui/surfaces";
import { Label, useColors } from "./ui/theme";
import { radius, space } from "./ui/tokens";

export function Search<T>({ uid, wallets, get, edit, back }: {
  uid: string; wallets: Wallet[]; get: GetPage<T>; edit: (row: ActivityRow) => void; back: () => void;
}) {
  const [text, change] = useState("");
  const names = useMemo(() => new Map(wallets.map(w => [w.id, w.name])), [wallets]);
  const search = useSearch(uid, text, names, get);
  const c = useColors();
  const header = <View style={section}>
    <Header title="Search" action={<IconButton label="Back" icon={<ArrowLeft color={c.ink} />} onPress={back} />} />
    <Field label="Find transactions" placeholder="Note, wallet, type, currency or category"
      returnKeyType="search" value={text} onChangeText={change} />
    <Label tone="muted" variant="caption" accessibilityLiveRegion="polite">
      {search.total} loaded · Newest first · UTC
    </Label>
    {search.loading ? <Animated.View entering={enter}><Skeleton label="Searching" /></Animated.View> : search.failed ?
      <ErrorState message="Could not load transactions." retry={search.next} /> :
      <>
        <Label>{search.items.length} matches in loaded history</Label>
        {search.more && <Button secondary label="Search 50 older transactions" onPress={search.next} />}
      </>}
  </View>;
  return <Screen><Ledger header={header} items={search.items} edit={edit}
    empty={!search.loading && !search.failed && !search.more} /></Screen>;
}

export function Exchange({ back, load, sources }: { back: () => void; load: LoadQuote; sources: string[] }) {
  const [base, choose] = useState(sources[0]);
  const [amount, input] = useState("1");
  const [target, select] = useState("");
  const [term, filter] = useState("");
  const { quote, loading, retry } = useQuote(base, load);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const c = useColors();
  const { hidden } = useVisibility();
  const locale = usePreferences()?.locale;
  const value = Number(amount.replace(",", "."));
  const valid = /^\d+(?:[.,]\d{1,6})?$/.test(amount.trim()) && value > 0 && Number.isFinite(value);
  const matches = quote?.rates.filter(r => (r.code + " " + (r.name ?? "")).toLowerCase().includes(term.trim().toLowerCase())) ?? [];
  const rate = matches.find(r => r.code === target) ?? matches[0];
  const date = quote?.updated;
  const age = date == null ? null : now - date;
  const stale = age == null || age < -300000 || age > 86400000;
  const format = (n: number) => n.toLocaleString(locale === "en-IN" ? "en-IN" : "en-US",
    { maximumSignificantDigits: 10 });
  return <Page title="Exchange rates" back={back}>
    <Picker label="From" options={sources.map(id => ({ id, name: id }))} value={base}
      onChange={code => { choose(code); filter(""); select(""); }} />
    <Field label={"Amount in " + base} value={amount} onChangeText={input}
      maxLength={16} keyboardType="decimal-pad" error={valid ? undefined : "Enter a positive amount."} />
    {loading ? <Animated.View entering={enter}><Skeleton label="Loading rates" /></Animated.View> : !quote ?
      <ErrorState message="Rates are unavailable." retry={retry} /> : <>
      <Field label="Find a target currency" value={term} onChangeText={filter} placeholder="Code or name" />
      {rate ? <>
        <Picker label="To" value={rate.code} onChange={select} options={matches.map(r =>
          ({ id: r.code, name: r.code + (r.name ? " · " + r.name : "") }))} />
        <Animated.View entering={enter} style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm }}>
          <Label tone="muted">1 {base} ≈ {format(rate.value)} {rate.code}</Label>
          {valid && <Label variant="heading">{hidden ? "Hidden" : Number.isFinite(value * rate.value)
            ? rate.code + " " + format(value * rate.value) : "Amount out of range"}</Label>}
        </Animated.View>
      </> : <Label>No matching target currency.</Label>}
      {stale && <Label accessibilityRole="alert" tone="expense">{age == null || age < 0 ?
        "Rate freshness unknown." : "Stale rate · More than 24 hours old."}</Label>}
      {date != null && <Label variant="caption">Provider update · {new Date(date).toISOString()}</Label>}
      <Label variant="caption" tone="muted">Retrieved · {new Date(quote.received).toISOString()}</Label>
      <Button secondary label="Refresh rates" onPress={retry} />
    </>}
    <Label variant="caption" tone="muted">Indicative rates only. No exchange or balance changes.</Label>
  </Page>;
}
