import { useFeedback } from "@/hooks/use-feedback";
import { InlineNotice } from "@/components/ui/notice";
import { outcome, walletNameError } from "@/utils/feedback";
import { useDraftExit } from "@/hooks/use-draft-exit";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { localTools } from "@/config/runtime";
import { useSubmission } from "@/hooks/use-submission";
import React, { useEffect, useRef, useState } from "react";
import { ScrollView } from "react-native";
import { router, useNavigation, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/auth-context";
import { useWallets } from "@/context/wallet-feed";
import { createOrUpdateWallet, createWalletRequestId } from "@/services/wallet-service";
import { SUPPORTED_CURRENCY_CODES } from "@/utils/money";
import { Wallet, walletCurrency } from "@/utils/analytics";
import { Button, Field } from "@/components/ui/controls";
import { Header, Screen } from "@/components/ui/surfaces";
import { Label, ThemeProvider } from "@/components/ui/theme";
import { Pending, Picker, inset, section } from "@/components/ledger";
import ImageUpload from "@/components/image-upload";

const storage = localTools()?.storage ?? AsyncStorage;
const currencies = SUPPORTED_CURRENCY_CODES.map(code => ({ id: code, name: code }));

export default function WalletModal() {
  const { id, scheme } = useLocalSearchParams<{ id?: string; scheme?: string }>();
  const uid = useAuth().user?.uid;
  const owner = useRef(uid);
  const feed = useWallets();
  const wallet = feed.data.find(w => w.id === id);
  if (!uid || owner.current !== uid) return null;
  return <ThemeProvider scheme={scheme === "light" ? "light" : "dark"}>
    <Screen>
      <ScrollView keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={[inset, section]}>
        <Header title={id ? "Edit wallet" : "New wallet"} />
        {id && !wallet ? <>
          <Pending feed={feed} label="wallet" />
          {!feed.loading && !feed.error && <Label>Wallet unavailable.</Label>}
          <Button label="Close" onPress={() => router.back()} />
        </> : <Form key={id ?? "new"} wallet={wallet} uid={uid} />}
      </ScrollView>
    </Screen>
  </ThemeProvider>;
}

function Form({ uid, wallet }: { uid: string; wallet?: Wallet }) {
  // Persist only a random request token. Never persist wallet fields.
  const pendingKey = "pending-wallet-v1." + uid;
  const [requestId, setRequest] = useState("");
  const [resuming, resume] = useState(false);
  useEffect(() => {
    if (wallet) return;
    let active = true;
    storage.getItem(pendingKey).then(id => {
      if (!active) return;
      resume(!!id);
      setRequest(id || createWalletRequestId());
    }).catch(() => { if (active) setError("Cannot check for an interrupted wallet save. Reopen the form."); });
    return () => { active = false; };
  }, [pendingKey, wallet]);
  const [name, setName] = useState(wallet?.name ?? "");
  const [image, setImage] = useState(wallet?.image ?? null);
  const [currency, setCurrency] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const original = useRef({ name, image }).current;
  const exit = useDraftExit(name !== original.name || image !== original.image || !!currency);
  const feedback = useFeedback();
  const navigation = useNavigation();
  const submission = useSubmission(uid, () => navigation.isFocused());

  async function submit() {
    if (walletNameError(name)) return setError(walletNameError(name));
    if (!wallet && !currency) return setError("Choose a currency for this wallet.");
    if (!submission.active() || !exit.begin() || !submission.begin()) return;
    let saved = false;
    setBusy(true);
    setError("");
    try {
      if (!wallet) {
        await storage.setItem(pendingKey, requestId);
        if (!submission.active()) return;
      }
      const result = await createOrUpdateWallet({ uid, name: name.trim(), image,
          ...(wallet ? { id: wallet.id } : { currencyCode: currency }) }, requestId);
      saved = result.success;
      if (!submission.active()) return;
      if (result.success) {
        if (!wallet) await storage.setItem(pendingKey, "").catch(() => {});
        if (submission.active()) { exit.saved(); feedback.notify(wallet ? "Wallet updated" : "Wallet created"); navigation.goBack(); }
      }
      else setError(outcome(result, "").message);
    } catch {
      if (submission.active()) setError(outcome(undefined, "").message);
    } finally {
      if (!saved) {
        exit.retry();
        submission.retry();
        if (submission.active()) setBusy(false);
      }
    }
  }

  return <>
    {!wallet && resuming && <>
      <Label>Previous save unconfirmed. Check your wallets first. Re-enter the original details to retry safely.</Label>
      <Button secondary disabled={busy} label="Start a distinct wallet instead" onPress={() => {
        setRequest(createWalletRequestId());
        resume(false);
        setError("");
      }} />
    </>}
    <Field label="Wallet name" value={name} error={name ? walletNameError(name) || undefined : undefined} editable={!busy} onChangeText={value => { setName(value); if (error === walletNameError(name)) setError(""); }}
      maxLength={80} placeholder="Everyday spending" />
    {wallet ? <Label tone="muted">Currency · {walletCurrency(wallet) ?? "Unconfirmed"}</Label> :
      <Picker label="Currency" options={currencies} value={currency} onChange={value => { setCurrency(value); if (error.startsWith("Choose a currency")) setError(""); }} />}
    <Label variant="caption" tone="muted">Currency is fixed when the wallet is created.</Label>
    {wallet ? <>
    <Label variant="section">Optional image</Label>
    <Label variant="caption" tone="muted">Only choose a public icon. Never upload receipts or personal information.</Label>
    <ImageUpload file={typeof image === "number" ? null : image} placeholder="Choose icon"
      onSelect={setImage} onClear={() => setImage(null)} />
    </> : <Label tone="muted">You can add a public icon after creating the wallet.</Label>}
    <InlineNotice message={busy ? "Waiting for wallet confirmation..." : error} kind={busy ? "pending" : "error"} />
    <Button loading={busy} disabled={!wallet && !requestId}
      label={wallet ? "Save changes" : "Create wallet"} onPress={() => submit()} />
    <Button disabled={busy} label="Cancel" secondary onPress={() => router.back()} />
    {wallet && <Label tone="muted">Wallet deletion is disabled pending trusted history verification.</Label>}
  </>;
}
