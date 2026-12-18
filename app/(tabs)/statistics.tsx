import React, { useState } from "react";
import { Statistics } from "@/components/statistics";
import { useAuth } from "@/context/auth-context";
import { useWallets } from "@/context/wallet-feed";
import { useReportFeed } from "@/hooks/use-ledger";
import type { ReportingPeriod } from "@/utils/reporting-date";
import { openActivity } from "@/utils/open-activity";

export default function StatisticsRoute() {
  const uid = useAuth().user?.uid;
  // The lazy tab owns exactly one query through blur. UID and report range invalidate it.
  return uid ? <Owner key={uid} uid={uid} /> : null;
}

const Owner = React.memo(function Owner({ uid }: { uid: string }) {
  const [period, change] = useState<ReportingPeriod>("weekly");
  const wallets = useWallets();
  const { feed, now } = useReportFeed(uid, period);
  return <Statistics wallets={wallets} transactions={feed} now={now}
    period={period} change={change} edit={openActivity} />;
});
