import React, { useState } from "react";
import { useNavigationState } from "@react-navigation/native";
import { Statistics } from "@/components/statistics";
import { useAuth } from "@/context/auth-context";
import { useWallets } from "@/context/wallet-feed";
import { useReportFeed } from "@/hooks/use-ledger";
import type { ReportingPeriod } from "@/utils/reporting-date";
import { openActivity } from "@/utils/open-activity";

export default function StatisticsRoute() {
  const uid = useAuth().user?.uid;
  // Keep the selected tab live while its transaction editor covers it.
  const focused = useNavigationState(state => state.routes[state.index]?.name === "statistics");
  return uid ? <Owner key={uid} uid={focused ? uid : ""} /> : null;
}

function Owner({ uid }: { uid: string }) {
  const [period, change] = useState<ReportingPeriod>("weekly");
  const wallets = useWallets();
  const { feed, now } = useReportFeed(uid, period);
  return <Statistics wallets={wallets} transactions={feed} now={now}
    period={period} change={change} edit={openActivity} />;
}
