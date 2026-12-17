import React, { useState } from "react";
import { Alert, View } from "react-native";
import { count, PreviewRoot } from "./preview-root";
import { SafeAreaView } from "react-native-safe-area-context";
import { Statistics } from "@/components/statistics";
import { Wallets } from "@/components/wallets";
import { Segments } from "@/components/ui/controls";
import { ThemeProvider } from "@/components/ui/theme";
import { ReportingPeriod } from "@/utils/reporting-date";
import { instant, ledgerFixtures } from "./ledger-fixtures";

const { wallets, data } = ledgerFixtures(count,
  process.env.EXPO_PUBLIC_LEDGER_CASE);
const legacy = process.env.EXPO_PUBLIC_LEDGER_CASE === "legacy";
const stub = () => Alert.alert("Ledger fixtures only");
const feed = { loading: false, error: null, retry: stub };
const accounts = { ...feed, data: legacy ? wallets.filter(w => w.id === "sample-3") : wallets };
const transactions = { ...feed, data };
const tabs = ["Wallets", "Statistics"] as const;

export default function Preview() {
  const [tab, setTab] = useState<typeof tabs[number]>("Wallets");
  return <PreviewRoot>{() => <>
    <View style={{ flex: 1 }}>
      {tab === "Wallets" ? <WalletSample /> : <ReportSample />}
    </View>
    <ThemeProvider scheme="dark"><SafeAreaView edges={["bottom"]}>
      <Segments options={tabs} value={tab} onChange={setTab} />
    </SafeAreaView></ThemeProvider>
  </>}</PreviewRoot>;
}

export function WalletSample() {
  const [id, select] = useState("");
  return <Wallets wallets={accounts} history={transactions} select={select}
    selected={wallets.find(w => w.id === id)} edit={stub} form={stub} />;
}

export function ReportSample() {
  const [period, change] = useState<ReportingPeriod>("weekly");
  return <Statistics wallets={accounts} transactions={transactions} period={period}
    now={instant} change={change} edit={stub} />;
}
