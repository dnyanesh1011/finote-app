import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import { orderBy, Timestamp, where } from "firebase/firestore";
import { useFirestoreData } from "./use-firestore-data";
import { getUtcReportingRange, ReportingPeriod, utcDateKey } from "@/utils/reporting-date";
import type { TransactionType } from "@/types";

export function useHistory(uid: string, walletId?: string) {
  const constraints = useMemo(() => uid && walletId ?
    [where("uid", "==", uid), where("walletId", "==", walletId)] : [], [uid, walletId]);
  return useFirestoreData<TransactionType>("transactions", constraints, !!walletId, true);
}

export function useReportFeed(uid: string, period: ReportingPeriod) {
  const [day, setDay] = useState(() => utcDateKey(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function sync() {
      clearTimeout(timer);
      const instant = new Date();
      setDay(utcDateKey(instant));
      const midnight = getUtcReportingRange("weekly", instant).endExclusive;
      timer = setTimeout(sync, midnight.getTime() - instant.getTime() + 50);
    }
    sync();
    const sub = AppState.addEventListener("change", value => { if (value === "active") sync(); });
    return () => { clearTimeout(timer); sub.remove(); };
  }, []);
  const now = useMemo(() => new Date(day + "T00:00:00Z"), [day]);
  const range = getUtcReportingRange(period, now);
  const start = period === "yearly" ? null : range.start.getTime();
  const end = range.endExclusive.getTime();
  const constraints = useMemo(() => uid ? [
    where("uid", "==", uid),
    ...(start === null ? [] : [where("date", ">=", Timestamp.fromMillis(start))]),
    where("date", "<", Timestamp.fromMillis(end)), orderBy("date", "desc"),
  ] : [], [uid, start, end]);
  const feed = useFirestoreData<TransactionType>("transactions", constraints, !!uid,true);
  return { feed, now };
}
