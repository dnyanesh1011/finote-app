import React, { useState } from "react";
import { Alert, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Statistics } from "@/components/statistics";
import { Wallets } from "@/components/wallets";
import { Segments } from "@/components/ui/controls";
import { ThemeProvider } from "@/components/ui/theme";
import { ReportingPeriod } from "@/utils/reporting-date";
import { instant, ledgerFixtures } from "./ledger-fixtures";

const count = Number(process.env.EXPO_PUBLIC_DASHBOARD_ROWS ?? 10);
const { wallets, data } = ledgerFixtures([0, 10, 100, 1000].includes(count) ? count : 10,
  process.env.EXPO_PUBLIC_LEDGER_CASE);
const stub = () => Alert.alert("Ledger fixtures only");
const feed = { loading: false, error: null, retry: stub };
const accounts = { ...feed, data: wallets };
const transactions = { ...feed, data };
const tabs = ["Wallets", "Statistics"] as const;

export default function Preview() {
  const [tab, setTab] = useState<typeof tabs[number]>("Wallets");
  const [id, select] = useState("");
  const [period, change] = useState<ReportingPeriod>("weekly");
  return <SafeAreaProvider>
    <View style={{ flex: 1 }}>
      {tab === "Wallets" ? <Wallets wallets={accounts} history={transactions} select={select}
        selected={wallets.find(w => w.id === id)} edit={stub} form={stub} /> :
        <Statistics wallets={accounts} transactions={transactions} period={period}
          now={instant} change={change} edit={stub} />}
    </View>
    <ThemeProvider scheme="dark"><SafeAreaView edges={["bottom"]}>
      <Segments options={tabs} value={tab} onChange={setTab} />
    </SafeAreaView></ThemeProvider>
  </SafeAreaProvider>;
}
