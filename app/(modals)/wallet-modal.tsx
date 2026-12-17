import { useSubmission } from "@/hooks/use-submission";
import React, { useRef, useState } from "react";
import { Alert, ScrollView } from "react-native";
import { router, useNavigation, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/auth-context";
import { useWallets } from "@/context/wallet-feed";
import { createOrUpdateWallet, deleteWallet } from "@/services/wallet-service";
import { SUPPORTED_CURRENCY_CODES } from "@/utils/money";
import { Wallet, walletCurrency } from "@/utils/analytics";
import { Button, Field } from "@/components/ui/controls";
import { Header, Screen } from "@/components/ui/surfaces";
import { Label, ThemeProvider } from "@/components/ui/theme";
import { Pending, Picker, inset, section } from "@/components/ledger";
import ImageUpload from "@/components/image-upload";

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
  const [name, setName] = useState(wallet?.name ?? "");
  const [image, setImage] = useState(wallet?.image ?? null);
  const [currency, setCurrency] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigation = useNavigation();
  const submission = useSubmission(uid, () => navigation.isFocused());

  async function submit(remove = false) {
    if (!submission.begin()) return;
    let saved = false;
    setBusy(true);
    setError("");
    try {
      const result = remove && wallet ? await deleteWallet(wallet.id) :
        await createOrUpdateWallet({ uid, name: name.trim(), image,
          ...(wallet ? { id: wallet.id } : { currencyCode: currency }) });
      saved = result.success;
      if (!submission.active()) return;
      if (result.success) router.back();
      else setError(result.msg || "Could not update this wallet.");
    } catch {
      if (submission.active()) setError("Wallet unavailable. Please try again.");
    } finally {
      if (!saved) {
        submission.retry();
        if (submission.active()) setBusy(false);
      }
    }
  }

  return <>
    <Field label="Wallet name" value={name} editable={!busy} onChangeText={setName}
      maxLength={80} placeholder="Everyday spending" />
    {wallet ? <Label tone="muted">Currency · {walletCurrency(wallet) ?? "Unconfirmed"}</Label> :
      <Picker label="Currency" options={currencies} value={currency} onChange={setCurrency} />}
    <Label variant="caption" tone="muted">Currency is fixed when the wallet is created.</Label>
    <Label variant="label">Optional image</Label>
    <Label variant="caption" tone="muted">Only choose a public icon. Never upload receipts or personal information.</Label>
    <ImageUpload file={typeof image === "number" ? null : image} placeholder="Choose icon"
      onSelect={setImage} onClear={() => setImage(null)} />
    {!!error && <Label accessibilityRole="alert" tone="expense">{error}</Label>}
    <Button loading={busy} disabled={!name.trim() || (!wallet && !currency)}
      label={wallet ? "Save changes" : "Create wallet"} onPress={() => submit()} />
    <Button disabled={busy} label="Cancel" secondary onPress={() => router.back()} />
    {wallet && <Button secondary disabled={busy} label="Delete wallet" onPress={() =>
      Alert.alert("Delete wallet?", "Only a wallet with verified empty history can be deleted.", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => submit(true) },
      ])} />}
  </>;
}
