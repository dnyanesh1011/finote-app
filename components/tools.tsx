import { useDraftExit } from "@/hooks/use-draft-exit";
import { useFeedback } from "@/hooks/use-feedback";
import { Reveal } from "./ui/surfaces";
import React, { useEffect, useRef, useState } from "react";
import { Keyboard, Platform, View } from "react-native";
import { Page } from "./account";
import { Picker } from "./ledger";
import { Button, Field } from "./ui/controls";
import { Money } from "./ui/finance";
import { Label, useColors } from "./ui/theme";
import { radius, space } from "./ui/tokens";
import { SUPPORTED_CURRENCY_CODES } from "@/utils/money";
import { dateRange, loan, split } from "@/utils/utilities";
import { utcDateKey } from "@/utils/reporting-date";
import { useVisibility } from "@/context/preferences";

type Back = { back: () => void };
const currencies = SUPPORTED_CURRENCY_CODES.map(id => ({ id, name: id }));

export function Calculator({ kind, back }: Back & { kind: "loan" | "split" }) {
  const borrowing = kind === "loan";
  const [currency, choose] = useState("INR");
  const [amount, input] = useState("");
  const [rate, interest] = useState("");
  const [count, duration] = useState("");
  const [output, set] = useState<ReturnType<typeof loan> | ReturnType<typeof split>>();
  const [error, fail] = useState("");
  const c = useColors();
  const { hidden } = useVisibility();
  const field = (update: (text: string) => void) => (value: string) => {
    update(value);
    set(undefined);
    fail("");
  };
  function calculate() {
    Keyboard.dismiss();
    try {
      set(borrowing ? loan(amount, rate, count) : split(amount, count));
      fail("");
    } catch (e) {
      fail(e instanceof Error ? e.message : "Check the entered values.");
    }
  }
  return <Page title={borrowing ? "Loan calculator" : "Split bill"} back={back}>
    <Picker label="Currency" options={currencies} value={currency} onChange={field(choose)} />
    <Field label={borrowing ? "Loan principal" : "Bill total"} keyboardType="decimal-pad"
      placeholder="0.00" maxLength={18} value={amount} onChangeText={field(input)} />
    {borrowing && <Field label="Annual interest (%)" value={rate} placeholder="0"
      keyboardType="decimal-pad" maxLength={12} onChangeText={field(interest)} />}
    <Field label={borrowing ? "Term in months" : "People, including you"} maxLength={4}
      keyboardType="number-pad" value={count} onChangeText={field(duration)} />
    {!!error && <Label accessibilityRole="alert" tone="expense">{error}</Label>}
    <Button label={borrowing ? "Estimate payment" : "Calculate shares"} onPress={calculate} />
    {output && <Reveal accessibilityLiveRegion="polite"
      style={{ padding: space.lg, backgroundColor: c.surface, gap: space.sm, borderRadius: radius.lg }}>
      {hidden ? <Label>Results hidden in Settings.</Label> : "emi" in output ? <>
        <Label tone="muted">Monthly payment (EMI)</Label>
        <Money large currency={currency} minor={output.emi} />
        <Label variant="caption">Total interest</Label>
        <Money currency={currency} minor={output.interest} />
        <Label variant="caption">Estimated total repayment</Label>
        <Money currency={currency} minor={output.total} />
      </> : <>
        {!!output.remainder && <>
          <Label>First {output.remainder} · each pays</Label>
          <Money currency={currency} minor={output.each + 1} />
        </>}
        <Label>{output.remainder ? "Remaining " + (output.shares.length - output.remainder) : "Everyone"} · each pays</Label>
        <Money currency={currency} minor={output.each} />
        <Label variant="caption">Total allocated</Label>
        <Money currency={currency} minor={output.minor} />
      </>}
    </Reveal>}
    <Label variant="caption" tone="muted">{borrowing ?
      "Estimate for fixed-rate monthly payments. Totals use unrounded payments. Fees, final instalment and lender terms may differ." :
      "Extra minor units go to the first people in order. No money moves and no transaction is created."}</Label>
  </Page>;
}

export function ExportForm({ back, save, preview, email }: Back & {
  email?: string | null;
  save: (from: string, through: string, active: () => boolean) => Promise<string>; preview?: boolean;
}) {
  const today = utcDateKey(new Date());
  const [from, start] = useState(today.slice(0, 8) + "01");
  const [through, end] = useState(today);
  const [message, set] = useState("");
  const [busy, loading] = useState(false);
  const active = useRef(true);
  const locked = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const exit = useDraftExit(false);
  async function run() {
    if (!active.current || locked.current || !exit.begin()) return;
    locked.current = true;
    loading(true);
    set("");
    try {
      const result = await save(from, through, () => active.current);
      if (active.current) set(result);
    } catch {
      if (active.current) set("Export failed. Check connectivity and storage, then retry. Discard any incomplete file.");
    } finally {
      locked.current = false;
      if (active.current) { exit.retry(); loading(false); }
    }
  }
  const feedback = useFeedback();
  function confirm() {
    Keyboard.dismiss();
    try { dateRange(from, through); } catch { set("Check both dates and their order. Use YYYY-MM-DD."); return; }
    feedback.confirm({
      title: "Save sensitive financial data?", message: "The CSV includes amounts, notes and IDs even when hidden. Choose a private local folder.",
      cancel: "Cancel", action: "Continue", accept: run,
    });
  }
  return <Page title="Export transactions" back={back}>
    <Label variant="label">{email ? "Account / " + email : "Current signed-in account"}</Label>
    <Label tone="muted">This CSV is not a complete account backup. You choose a private folder on this Android device. Finote does not upload this file.</Label>
    <Label>CSV · Inclusive UTC dates</Label>
    <Label tone="muted">Your dated transactions only. Excludes wallet balances, images and receipts. Up to 10,000 rows per file.</Label>
    <Field editable={!busy} label="From · YYYY-MM-DD" value={from} onChangeText={text => { set(""); start(text); }} />
    <Field editable={!busy} label="Through · YYYY-MM-DD" value={through} onChangeText={text => { set(""); end(text); }} />
    <View style={{ gap: space.sm }}>
      <Label variant="caption" tone="muted">Avoid edits during export. Import amounts and IDs as text for full precision. The file is unencrypted.</Label>
      {busy && <Label accessibilityLiveRegion="polite">Preparing export...</Label>}
      {!!message && <Label accessibilityLiveRegion="polite" accessibilityRole="alert">{message}</Label>}
      {Platform.OS === "android" || preview ?
        <Button label={preview ? "Test CSV in memory" : "Save CSV on device"} onPress={confirm} loading={busy} /> :
        <Label>Local CSV export is available on Android.</Label>}
    </View>
  </Page>;
}
