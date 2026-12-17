import React, { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { PreviewRoot, count } from "./preview-root";
import type { ActivityRow } from "@/utils/dashboard";
import Dashboard from "@/components/dashboard";
import { fixtures } from "./dashboard-fixtures";

const retry = () => Alert.alert("Fixture only");
const feed = { loading: false, error: null, retry };
const scenario = process.env.EXPO_PUBLIC_LEDGER_CASE;
const data = fixtures(scenario === "empty" ? 0 : count).map(item => scenario === "legacy"
  ? { ...item, currencyCode: undefined, moneyVersion: 1, amountMinorUnits: undefined }
  : item);
const totalIncomeMinorUnits = count / 5 * 100000;
const totalExpensesMinorUnits = count / 5 * 4 * 12345;
const wallets = { ...feed, data: scenario === "legacy" ? [{ name: "Archive", image: null, amount: 42 }] : scenario === "empty" ? [] : [{
  name: "Sample", image: null, currencyCode: "INR", moneyVersion: 2, currencyOrigin: "created-v1",
  amountMinorUnits: totalIncomeMinorUnits - totalExpensesMinorUnits,
  totalIncomeMinorUnits, totalExpensesMinorUnits,
}] };

export default function Preview() {
  return <PreviewRoot>{() => <HomeSample />}</PreviewRoot>;
}

export function HomeSample({ review = () => Alert.alert("Open the tabs preview to review wallets.") }: { review?: () => void }) {
  const [phase, setPhase] = useState(process.env.EXPO_PUBLIC_LEDGER_CASE === "recover" ? "loading" : "ready");
  useEffect(() => {
    if (phase !== "loading") return;
    const timer = setTimeout(() => setPhase("failed"), 1200);
    return () => clearTimeout(timer);
  }, [phase]);
  const [transactions, setTransactions] = useState(data);
  const edit = useCallback((row: ActivityRow) => setTransactions(items => items.map(item => item.id === row.id
        ? { ...item, description: item.description === "Updated" ? "Example" : "Updated" } : item)), []);
  return <Dashboard review={review} preview name="Ari" wallets={wallets} transactions={{
    loading: phase === "loading", error: phase === "failed" ? "sample" : null,
    retry: () => setPhase("ready"), data: transactions }}
      create={type => Alert.alert("Add " + type)} search={retry} edit={edit}
      onLoad={({ elapsedTimeInMs }) => console.info("Fixture list first draw", count, elapsedTimeInMs)} />;
}
