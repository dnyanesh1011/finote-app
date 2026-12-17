import { fixtures } from "./dashboard-fixtures";
import type { Wallet } from "@/utils/analytics";

export const instant = new Date("2026-12-16T12:00:00Z");
export function ledgerFixtures(count: number, scenario = "mixed") {
  const empty = scenario === "empty";
  const wallets: Wallet[] = empty ? [] : ["INR", "USD", "INR", undefined].map((currencyCode, i) => ({
    id: "sample-" + i, uid: "demo", name: ["Everyday", "Studio", "Reserve", "Archive"][i],
    image: null, currencyCode, moneyVersion: currencyCode ? 2 : 1, currencyOrigin: currencyCode ? "created-v1" : undefined,
    amountMinorUnits: i === 2 ? 876543210987654 : 80000000,
    totalIncomeMinorUnits: 0, totalExpensesMinorUnits: 0,
  }));
  const data = fixtures(empty ? 0 : count).map((t, i) => {
    const wallet = wallets[i % wallets.length];
    const type = scenario === "zero-income" ? "expense" : t.type;
    const minor = scenario === "negative" && type === "income" ? 100 : t.amountMinorUnits!;
    wallet.amountMinorUnits! += type === "income" ? minor : -minor;
    if (type === "income") wallet.totalIncomeMinorUnits! += minor;
    else wallet.totalExpensesMinorUnits! += minor;
    return { ...t, type, amount: minor / 100, amountMinorUnits: minor,
      walletId: wallet.id, currencyCode: wallet.currencyCode, moneyVersion: wallet.moneyVersion,
      date: new Date(instant.getTime() - i * 600000 - (i % 2 ? 0 : 1000)) };
  });
  return { wallets, data };
}
