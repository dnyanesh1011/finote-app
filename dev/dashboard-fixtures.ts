import type { Activity } from "@/utils/dashboard";

export function fixtures(count: number): Activity[] {
  return Array.from({ length: count }, (_, i) => ({
    id: "fixture-" + i, uid: "demo", walletId: "wallet",
    type: i % 5 === 0 ? "income" : "expense", category: i % 2 ? "rent" : "groceries",
    description: "Example " + (i + 1), date: new Date(Date.UTC(2026, 11, 16 - Math.floor(i / 5))),
    currencyCode: "INR", moneyVersion: 2, currencyOrigin: "created-v1", amountMinorUnits: i % 5 ? 12345 : 100000,
    amount: i % 5 ? 123.45 : 1000,
  }));
}
