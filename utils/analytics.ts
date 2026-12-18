import { trustedMoney, SUPPORTED_CURRENCY_CODES } from "./money";
import type { WalletType } from "@/types";
import type { Activity } from "./dashboard";
import { groupTransactionsByPeriod } from "./transaction-statistics";
import { getUtcReportingRange, ReportingPeriod, utcDateKey } from "./reporting-date";

export type Wallet = WalletType & { id: string };
export type Feed<T> = { cached?:boolean; disconnected?:boolean; data: T[]; loading: boolean; error: string | null; retry: () => void };

export function walletCurrency(wallet: WalletType) {
  const code = wallet.currencyCode;
  return trustedMoney(wallet) && code && SUPPORTED_CURRENCY_CODES.includes(code) ? code : null;
}

export function historyFor(items: Activity[], wallet: Wallet) {
  const currency = walletCurrency(wallet);
  return items.filter(t => t.walletId === wallet.id && t.uid === wallet.uid)
    .map(t => currency && t.currencyCode === currency ? t : { ...t, currencyCode: undefined })
    .sort((a, b) => time(b) - time(a));
}

function time(t: Activity) {
  return typeof t.date === "string" ? Date.parse(t.date) :
    t.date instanceof Date ? t.date.getTime() : t.date?.toMillis?.() ?? NaN;
}

export function activityYear(item: Activity) {
  return String(new Date(time(item)).getUTCFullYear());
}

export function partition(items: Activity[], wallets: Wallet[], period: ReportingPeriod, now: Date) {
  const lookup = new Map(wallets.map(w => [w.id, w]));
  const groups = new Map<string, Activity[]>();
  let excluded = 0;
  const range = getUtcReportingRange(period, now);
  for (const t of items) {
    const stamp = time(t);
    if ((period !== "yearly" && stamp < range.start.getTime()) || stamp >= range.endExclusive.getTime()) continue;
    const wallet = lookup.get(t.walletId);
    const code = wallet && walletCurrency(wallet);
    if (!Number.isFinite(stamp) || !wallet || wallet.uid !== t.uid || !code ||
        !trustedMoney(t) || code !== t.currencyCode) {
      excluded++;
      continue;
    }
    const list = groups.get(code) ?? [];
    list.push(t);
    groups.set(code, list);
  }
  return { groups, excluded };
}

function add(a: number, b: number) {
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) throw new Error("Unsafe report total");
  return sum;
}

export function report(items: Activity[], period: ReportingPeriod, now: Date) {
  try {
    if (!items.length || items.some(t => !trustedMoney(t) || !t.currencyCode)) return null;
    const grouped = groupTransactionsByPeriod(items, period, now);
    let income = 0, expense = 0;
    const categories = new Map<string, number>();
    for (const bucket of grouped.stats) {
      income = add(income, bucket.incomeMinorUnits);
      expense = add(expense, bucket.expenseMinorUnits);
    }
    for (const t of grouped.transactions) {
      if (t.type !== "expense") continue;
      const key = typeof t.category === "string" && t.category ? t.category : "Other";
      categories.set(key, add(categories.get(key) ?? 0, t.amountMinorUnits!));
    }
    const net = income - expense;
    const rate = income > 0 && net >= 0 ? net / income * 100 : null;
    const savings = rate === null ? null : rate > 0 && rate < 0.1 ? "<0.1%" :
      expense > 0 && rate > 99.9 ? ">99.9%" : rate.toFixed(1) + "%";
    const range = getUtcReportingRange(period, now);
    const start = period === "yearly" ? grouped.stats[0]?.key + "-01-01" : utcDateKey(range.start);
    const end = utcDateKey(new Date(range.endExclusive.getTime() - 1));
    return { income, expense, net, savings, buckets: grouped.stats, start, end,
      categories: [...categories].sort((a, b) => b[1] - a[1]) };
  } catch {
    return null;
  }
}
