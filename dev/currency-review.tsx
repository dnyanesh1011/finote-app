import { useDraftExit } from "@/hooks/use-draft-exit";
import React, { useRef, useState } from "react";
import { View } from "react-native";
import { Picker } from "@/components/ledger";
import { Button } from "@/components/ui/controls";
import { Label } from "@/components/ui/theme";
import { Wallet, walletCurrency } from "@/utils/analytics";
import { SUPPORTED_CURRENCY_CODES } from "@/utils/money";
import { auth, host, session } from "./local-firebase";
import lab from "./lab.json";

const reviewHelp = {
  choices: "Check the wallet and each entry separately. An older entry may use a different currency. Leave this review if you cannot verify them all.",
  conflict: "Conflicting currencies. Confirmation blocked. Every entry must match the wallet. Check the original records before continuing.",
  uncertain: "Confirmation could not be verified. Reconnect and reopen the wallet to check its status before trying again.",
};

const options = SUPPORTED_CURRENCY_CODES.map(id => ({ id, name: id }));
type Proposal = { review: string; plan: {
  walletId: string; name: string; opening: number; income: number; expense: number; balance: number;
  rows: { id: string; amount: number; type: string; date: string }[];
} };

export function CurrencyReview({ wallet }: { wallet: Wallet }) {
  const [proposal, show] = useState<Proposal>();
  const [choices, choose] = useState(["", "", ""]);
  const [reviewing, review] = useState(false);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [done, finish] = useState("");
  const lock = useRef(false);
  const exit = useDraftExit(!done && !!proposal && choices.some(Boolean));
  const owner = auth.currentUser;
  if (!owner || owner.uid !== wallet.uid || !owner.email?.startsWith("historical-") ||
      wallet.id !== owner.uid + "-0") return null;
  const code = choices[0];
  const complete = !!code && choices.every(c => c === code);
  const confirmed = done || walletCurrency(wallet);
  if (confirmed) return <Label accessibilityLiveRegion="polite">Currency confirmed as {confirmed}. No exchange conversion.</Label>;

  function cancel() {
    show(undefined);
    choose(["", "", ""]);
    review(false);
    fail("");
  }
  async function request(user: NonNullable<typeof owner>, action: "review" | "confirm") {
    if (lock.current || user !== auth.currentUser || !exit.begin()) return;
    lock.current = true;
    wait(true);
    fail("");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const token = await user.getIdToken();
      if (auth.currentUser !== user) return;
      const response = await fetch("http://" + host + ":" + lab.control + "/" + action + "/historical", {
        method: "POST", signal: controller.signal, headers: {
          authorization: "Bearer " + token, "x-finote-session": session,
          "x-finote-review": proposal?.review ?? "", "x-finote-currencies": choices.join(","),
        },
      });
      if (response.status === 409) {
        cancel();
        fail("Confirmation blocked. The history changed or the evidence conflicts. Verify the opening balance and each record.");
        return;
      }
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (auth.currentUser !== user) return;
      if (data.confirmed) { exit.saved(); finish(data.confirmed); }
      else if (data.plan?.walletId === wallet.id && data.review) show(data);
      else throw new Error();
    } catch {
      cancel();
      fail(reviewHelp.uncertain);
    } finally {
      clearTimeout(timer);
      exit.retry();
      lock.current = false;
      wait(false);
    }
  }
  const plan = proposal?.plan;
  return <View style={{ gap: 12 }}>
    {busy && <Label accessibilityLiveRegion="polite">Checking the wallet and its history...</Label>}
    {!!error && <Label accessibilityRole="alert">{error}</Label>}
    {!plan ? <Button loading={busy} label="Review historical currency" onPress={() => request(owner, "review")} /> :
      <>
        <Label variant="label">{plan.name} / verified opening {plan.opening}</Label>
        <Label>Income {plan.income} / expenses {plan.expense} / balance {plan.balance}</Label>
        {plan.rows.map((row, i) => <Label key={row.id}>Record {i + 1} / {row.date.slice(0, 10)} UTC / {row.type} {row.amount}</Label>)}
        {reviewing ? <>
          <Label>Confirm {code} for this wallet and both listed records. Their IDs and values stay unchanged. No exchange conversion. This decision is recorded and cannot be edited here.</Label>
          <Button label={"Confirm " + code} disabled={!complete} loading={busy} onPress={() => request(owner, "confirm")} />
        </> : <>
          <Label>{reviewHelp.choices}</Label>
          {choices.map((value, i) => <Picker key={i} label={i ? "Record " + i : "Wallet"} options={options}
            value={value} onChange={next => choose(old => old.map((v, j) => i === j ? next : v))} />)}
          {choices.every(Boolean) && !complete && <Label tone="expense">{reviewHelp.conflict}</Label>}
          <Button label="Review changes" disabled={!complete} onPress={() => review(true)} />
        </>}
        <Button secondary label="Cancel" disabled={busy} onPress={cancel} />
      </>}
  </View>;
}
