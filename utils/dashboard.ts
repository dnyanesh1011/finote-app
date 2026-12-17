import { trustedMoney, readMoneyMinorUnits, SUPPORTED_CURRENCY_CODES } from "./money";
import type { TransactionType, WalletType } from "@/types";
import { utcDateKey } from "./reporting-date";

const headingDate = new Intl.DateTimeFormat("en-US", {
  year: "numeric", month: "short", day: "numeric", timeZone: "UTC",
});

export type Activity = TransactionType & { id: string };
export type Direction = "income" | "expense";

function confirmed(record: WalletType | TransactionType) {
  return trustedMoney(record) && record.currencyCode &&
    SUPPORTED_CURRENCY_CODES.includes(record.currencyCode) ? record.currencyCode : null;
}

type Total = { currency: string; balance: number; income: number; expense: number };

export function walletSummary(wallets: WalletType[]) {
  const groups = new Map<string, Total>();
  let excluded = 0;
  for (const wallet of wallets) {
    const currency = confirmed(wallet);
    if (!currency) {
      excluded++;
      continue;
    }
    const previous = groups.get(currency);
    try {
      const balance = (previous?.balance ?? 0) + readMoneyMinorUnits(wallet);
      const income = (previous?.income ?? 0) + readMoneyMinorUnits(wallet, "totalIncome", "totalIncomeMinorUnits");
      const expense = (previous?.expense ?? 0) + readMoneyMinorUnits(wallet, "totalExpenses", "totalExpensesMinorUnits");
      if (![balance, income, expense].every(Number.isSafeInteger)) return null;
      groups.set(currency, { currency, balance, income, expense });
    } catch {
      return null;
    }
  }
  return { totals: [...groups.values()].sort((a, b) => a.currency.localeCompare(b.currency)), excluded };
}

// Preserve the query's descending order. Date headings share their first row's key.
export function activityRows(items: Activity[]) {
  let previous = "";
  return items.map(item => {
    const date = typeof item.date === "string" ? new Date(item.date)
      : item.date instanceof Date ? item.date : item.date?.toDate?.();
    const valid = date && Number.isFinite(date.getTime());
    const day = valid ? utcDateKey(date) : "invalid";
    const heading = previous === day ? null : valid ? headingDate.format(date) : "Date unavailable";
    previous = day;
    const currency = confirmed(item);
    return {
      id: item.id, revision: item.revision ?? 0, heading, currency, minor: item.amountMinorUnits,
      type: item.type, category: typeof item.category === "string" ? item.category : "",
      description: typeof item.description === "string" ? item.description : "",
      iso: valid ? date.toISOString() : null, walletId: item.walletId, uid: item.uid,
      amount: item.amount, image: typeof item.image === 'string' ? item.image : null,
    };
  });
}

export type ActivityRow = ReturnType<typeof activityRows>[number];

export function editParams(row: ActivityRow) {
  if (!row.iso) return null;
  return {
    id: row.id, revision: String(row.revision), type: row.type, amount: String(row.amount), category: row.category,
    date: row.iso, description: row.description, image: row.image,
    uid: row.uid, walletId: row.walletId,
  };
}
