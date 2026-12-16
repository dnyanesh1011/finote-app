import React, { useState } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Dashboard from "@/components/dashboard";
import { fixtures } from "./dashboard-fixtures";

const requested = Number(process.env.EXPO_PUBLIC_DASHBOARD_ROWS ?? 10);
const count = [0, 10, 100, 1000].includes(requested) ? requested : 10;
const retry = () => Alert.alert("Fixture only");
const feed = { loading: false, error: null, retry };
const data = fixtures(count);
const totalIncomeMinorUnits = count / 5 * 100000;
const totalExpensesMinorUnits = count / 5 * 4 * 12345;
const wallets = { ...feed, data: [{
  name: "Sample", image: null, currencyCode: "INR", moneyVersion: 2,
  amountMinorUnits: totalIncomeMinorUnits - totalExpensesMinorUnits,
  totalIncomeMinorUnits, totalExpensesMinorUnits,
}] };

export default function Preview() {
  const [transactions, setTransactions] = useState(data);
  return <SafeAreaProvider>
    <Dashboard preview name="Ari" wallets={wallets} transactions={{ ...feed, data: transactions }}
      create={type => Alert.alert("Add " + type)} search={retry}
      edit={row => setTransactions(items => items.map(item => item.id === row.id
        ? { ...item, description: item.description === "Updated" ? "Example" : "Updated" } : item))}
      onLoad={({ elapsedTimeInMs }) => console.info("Fixture list first draw", count, elapsedTimeInMs)} />
  </SafeAreaProvider>;
}
