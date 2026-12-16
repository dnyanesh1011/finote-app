import { firestore } from "@/config/firebase";
import { ResponseType, TransactionType } from "@/types";
import {
  collection,
  getDocs,
  orderBy,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import {
  getUtcReportingRange,
  ReportingPeriod,
} from "@/utils/reporting-date";
import { scale } from "@/utils/styling";
import { colors } from "@/constants/theme";
import { groupTransactionsByPeriod } from "@/utils/transaction-statistics";

const fetchStats = async (
  uid: string,
  period: ReportingPeriod,
  now = new Date()
): Promise<ResponseType> => {
  try {
    if (!uid) throw new Error("Sign in to view statistics.");
    const constraints =
      period === "yearly"
        ? [where("uid", "==", uid), orderBy("date", "asc")]
        : (() => {
            const range = getUtcReportingRange(period, now);
            return [
              where("date", ">=", Timestamp.fromDate(range.start)),
              where("date", "<", Timestamp.fromDate(range.endExclusive)),
              where("uid", "==", uid),
              orderBy("date", "asc"),
            ];
          })();
    const snapshot = await getDocs(
      query(collection(firestore, "transactions"), ...constraints)
    );
    const transactions = snapshot.docs.map((document) => ({
      ...document.data(),
      id: document.id,
    })) as TransactionType[];
    const grouped = groupTransactionsByPeriod(transactions, period, now);
    const stats = grouped.stats.flatMap((bucket) => [
      {
        value: bucket.income,
        label: bucket.label,
        spacing: scale(4),
        labelWidth: scale(35),
        frontColor: colors.primary,
      },
      {
        value: bucket.expense,
        frontColor: colors.rose,
      },
    ]);
    return {
      success: true,
      data: {
        stats,
        transactions: grouped.transactions,
        currencyCode: grouped.currencyCode,
      },
    };
  } catch (error) {
    return {
      success: false,
      msg:
        error instanceof Error
          ? error.message
          : "Could not load transaction statistics.",
    };
  }
};

export const fetchWeeklyStats = (uid: string): Promise<ResponseType> =>
  fetchStats(uid, "weekly");

export const fetchMonthlyStats = (uid: string): Promise<ResponseType> =>
  fetchStats(uid, "monthly");

export const fetchYearlyStats = (uid: string): Promise<ResponseType> =>
  fetchStats(uid, "yearly");
