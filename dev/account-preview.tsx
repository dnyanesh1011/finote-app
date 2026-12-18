import React, { useEffect, useState } from "react";
import { Alert, BackHandler } from "react-native";
import { Destination, EditProfile, More, Profile, Settings } from "@/components/account";
import { Exchange, Search } from "@/components/discovery";
import { Calculator, ExportForm } from "@/components/tools";
import { saveDeviceCsv } from "@/services/device-csv";
import { dateRange } from "@/utils/utilities";
import { ledgerFixtures } from "./ledger-fixtures";

import { PreviewRoot, count } from "./preview-root";
const { data, wallets } = ledgerFixtures(count);
const emptyPage = async () => ({ items: [] });
const samplePage = async (_uid: string, cursor = 0) => ({
  items: data.slice(cursor, cursor + 50), cursor: cursor + 50 < data.length ? cursor + 50 : undefined,
});
async function sampleQuote(code: string) {
  await new Promise(resolve => setTimeout(resolve, 350));
  if (code === "EUR") throw new Error("Simulated rate failure");
  const now = Date.now();
  return { rates: [{ code: code === "USD" ? "INR" : "USD", value: code === "USD" ? 80 : 0.0125 }],
    updated: code === "USD" ? now : now - 90000000, received: now };
}
const example = () => Alert.alert("Account preview only", "No real account, provider or financial operation.");
const demoSave = async (from: string, through: string, active: () => boolean) => {
  const range = dateRange(from, through);
  return saveDeviceCsv("demo", range, () => {
    if (!active()) throw new Error("Preview closed");
  }, async () => data.filter(item => item.date >= range.start && item.date < range.end));
};

export function Gallery({ switchUser, uid }: { uid: string; switchUser: () => void }) {
  const [route, show] = useState<Destination | "more">("more");
  const [name, rename] = useState(uid === "other" ? "Alex - Sample account" : "Sam · Sample account");
  const user = { uid, name, email: uid === "other" ? "alex@example.invalid" : "sam@example.invalid" };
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
    case "profile": return <Profile user={user} go={go} back={back} logout={async () => { switchUser(); return true; }} />;
    case "edit": return <EditProfile user={user} back={back} save={async value => { rename(value); return true; }} />;
    case "security": return <Settings securityOnly back={back} />;
    case "settings": return <Settings back={back} />;
    case "search": return <Search uid="demo" get={uid === "demo" ? samplePage : emptyPage} wallets={wallets} edit={example} back={back} />;
    case "rates": return <Exchange back={back} sources={["USD", "INR", "EUR"]} load={sampleQuote} />;
    case "export": return <ExportForm save={uid === "demo" ? demoSave : async () => "No sample data for this account."} back={back} />;
    case "loan":
    case "split": return <Calculator key={route} kind={route} back={back} />;
    default: return <More user={user} go={go} logout={async()=>{switchUser(); return true;}} />;
  }
}

export default function AccountPreview() {
  return <PreviewRoot>{(switchUser, uid) => <Gallery uid={uid} switchUser={switchUser} />}</PreviewRoot>;
}
