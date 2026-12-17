import {
  trustedMoney,
  readMoneyMinorUnits,
  readTwoDecimalCurrencyCode,
} from "./money";
import { TransactionType } from "@/types";
import {
  getUtcMonths,
  getUtcReportingRange,
  getUtcWeekDays,
  getUtcYears,
  ReportingPeriod,
  utcDateKey,
  utcMonthKey,
} from "@/utils/reporting-date";

import { Timestamp } from "firebase/firestore";

const dateFromValue = (value: TransactionType["date"]): Date => {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new Error("A transaction contains an invalid date.");
  }
  return date;
};

export const groupTransactionsByPeriod = (
  transactions: TransactionType[],
  period: ReportingPeriod,
  now = new Date()
) => {
  const datedTransactions = transactions.map((transaction) => ({
    transaction,
    date: dateFromValue(transaction.date),
  }));
  const firstDate = datedTransactions.reduce<Date | undefined>(
    (earliest, item) =>
      !earliest || item.date < earliest ? item.date : earliest,
    undefined
  );
  const range = getUtcReportingRange(period, now, firstDate);

  const buckets =
    period === "weekly"
      ? getUtcWeekDays(now).map((item) => ({
          key: item.date,
          label: item.day,
          incomeMinorUnits: 0,
          expenseMinorUnits: 0,
        }))
      : period === "monthly"
        ? getUtcMonths(now).map((item) => ({
            key: item.key,
            label: item.month,
            incomeMinorUnits: 0,
            expenseMinorUnits: 0,
          }))
        : getUtcYears(
            firstDate?.getUTCFullYear() ?? now.getUTCFullYear(),
            now.getUTCFullYear()
          ).map((item) => ({
            key: item.year,
            label: item.year,
            incomeMinorUnits: 0,
            expenseMinorUnits: 0,
          }));
  const bucketsByKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  const currencies = new Set<string>();
  const visibleTransactions: TransactionType[] = [];

  for (const { transaction, date } of datedTransactions) {
    if (date < range.start || date >= range.endExclusive) continue;
    if (transaction.type !== "income" && transaction.type !== "expense") {
      throw new Error("A transaction contains an unsupported type.");
    }
    if (!trustedMoney(transaction)) throw new Error("Currency provenance requires review.");
    const code = transaction.currencyCode;
    const currencyCode = code && currencies.has(code) ? code : readTwoDecimalCurrencyCode(transaction);
    currencies.add(currencyCode);
    if (currencies.size > 1) {
      throw new Error(
        "Statistics cannot combine transactions in different currencies."
      );
    }
    const amountMinorUnits = readMoneyMinorUnits(transaction);
    if (amountMinorUnits <= 0) {
      throw new Error("A transaction contains an invalid amount.");
    }
    const key =
      period === "weekly"
        ? utcDateKey(date)
        : period === "monthly"
          ? utcMonthKey(date)
          : String(date.getUTCFullYear());
    const bucket = bucketsByKey.get(key);
    if (bucket) {
      if (transaction.type === "income") {
        bucket.incomeMinorUnits += amountMinorUnits;
        if (!Number.isSafeInteger(bucket.incomeMinorUnits)) {
          throw new Error("Statistics income exceeds the safe calculation range.");
        }
      } else {
        bucket.expenseMinorUnits += amountMinorUnits;
        if (!Number.isSafeInteger(bucket.expenseMinorUnits)) {
          throw new Error("Statistics expenses exceed the safe calculation range.");
        }
      }
      visibleTransactions.push(transaction);
    }
  }

  return {
    stats: buckets.map((bucket) => ({
      ...bucket,
      income: bucket.incomeMinorUnits / 100,
      expense: bucket.expenseMinorUnits / 100,
    })),
    transactions: visibleTransactions,
    currencyCode: currencies.values().next().value ?? null,
  };
};
