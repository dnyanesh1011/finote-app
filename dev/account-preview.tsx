import React, { useEffect, useState } from "react";
import { Alert, BackHandler } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Destination, EditProfile, More, Profile, Settings } from "@/components/account";
import { Exchange, Search } from "@/components/discovery";
import { Calculator, ExportForm } from "@/components/tools";
import PreferenceRoot from "@/components/preference-root";
import { AccountVisibility, PreferencesProvider } from "@/context/preferences";
import { dateRange, transactionCsv } from "@/utils/utilities";
import { ledgerFixtures } from "./ledger-fixtures";

const storage = {
  getItem: (key: string) => AsyncStorage.getItem("preview." + key),
  setItem: (key: string, value: string) => AsyncStorage.setItem("preview." + key, value),
};
const { data, wallets } = ledgerFixtures(100);
const samplePage = async (_uid: string, cursor = 0) => ({
  items: data.slice(cursor, cursor + 50), cursor: cursor === 0 ? 50 : undefined,
});
async function sampleQuote(code: string) {
  await new Promise(resolve => setTimeout(resolve, 350));
  if (code === "EUR") throw new Error("Simulated rate failure");
  const now = Date.now();
  return { rates: [{ code: code === "USD" ? "INR" : "USD", value: code === "USD" ? 80 : 0.0125 }],
    updated: code === "USD" ? now : now - 90000000, received: now };
}
const example = () => Alert.alert("Account preview only", "No real account, provider or financial operation.");
const demoSave = async () => {
  const csv = transactionCsv("demo", data, dateRange("2026-12-01", "2026-12-31"));
  return "Synthetic December fixture only · " + csv.length + " characters. No file saved.";
};

function Gallery() {
  const [route, show] = useState<Destination | "more">("more");
  const [name, rename] = useState("Sam · Sample account");
  const user = { uid: "demo", name, email: "sam@example.invalid" };
  const back = () => show("more");
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (route === "more") return false;
      show("more");
      return true;
    });
    return () => sub.remove();
  }, [route]);
  const go = (to: Destination) => {
    if (["wallet", "statistics", "password"].includes(to)) example();
    else show(to);
  };
  switch (route) {
    case "profile": return <Profile user={user} go={go} back={back} logout={async () => { example(); return false; }} />;
    case "edit": return <EditProfile user={user} back={back} save={async value => { rename(value); return true; }} />;
    case "settings": return <Settings back={back} />;
    case "search": return <Search uid="demo" get={samplePage} wallets={wallets} edit={example} back={back} />;
    case "rates": return <Exchange back={back} sources={["USD", "INR", "EUR"]} load={sampleQuote} />;
    case "export": return <ExportForm preview save={demoSave} back={back} />;
    case "loan":
    case "split": return <Calculator key={route} kind={route} back={back} />;
    default: return <More user={user} go={go} />;
  }
}

export default function AccountPreview() {
  return <SafeAreaProvider><PreferencesProvider storage={storage}>
    <PreferenceRoot><AccountVisibility uid="demo" storage={storage}>
      <Gallery />
    </AccountVisibility></PreferenceRoot>
  </PreferencesProvider></SafeAreaProvider>;
}
