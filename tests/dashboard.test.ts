import { expect, it } from "vitest";
import { fixtures } from "../dev/dashboard-fixtures";
import { activityRows, editParams, walletSummary } from "../utils/dashboard";

const wallet = {
  name: "Wallet", image: null, moneyVersion: 2, currencyOrigin: "created-v1", currencyCode: "INR",
  amountMinorUnits: 1234, totalIncomeMinorUnits: 1240, totalExpensesMinorUnits: 6,
};

it("keeps currencies separate and flags unconfirmed history", () => {
  expect(walletSummary([wallet, wallet, { ...wallet, currencyCode: "USD" },
    { ...wallet, moneyVersion: 1 }, { ...wallet, currencyCode: undefined }])).toEqual({
    excluded: 2, totals: [
      { currency: "INR", balance: 2468, income: 2480, expense: 12 },
      { currency: "USD", balance: 1234, income: 1240, expense: 6 },
    ],
  });
});

it("rejects unsafe sums and malformed canonical totals", () => {
  expect(walletSummary([wallet, { ...wallet, amountMinorUnits: Number.MAX_SAFE_INTEGER }])).toBeNull();
  expect(walletSummary([{ ...wallet, totalIncomeMinorUnits: 1.2 }])).toBeNull();
  expect(walletSummary([])?.totals).toEqual([]);
});

it.each([0, 10, 100, 1000])("prepares %i immutable fixture rows with stable keys", count => {
  const items = fixtures(count);
  const start = performance.now();
  const rows = activityRows(items);
  console.info("Synthetic grouping", count, (performance.now() - start).toFixed(2), "ms");
  expect(new Set(rows.map(row => row.id)).size).toBe(count);
  expect(rows.filter(row => row.heading)).toHaveLength(count / 5);
  expect(rows.map(row => row.id)).toEqual(items.map(item => item.id));
});

it("groups by UTC, preserves edit fields and leaves unknown currency unassigned", () => {
  const items = fixtures(3);
  items[0].date = "2026-12-17T01:00:00+05:30";
  items[1].currencyCode = undefined;
  items[2].date = "invalid";
  const rows = activityRows(items);
  expect(rows[0].heading).toBe("Dec 16, 2026");
  expect(rows[1].heading).toBeNull();
  expect(rows[1].currency).toBeNull();
  expect(editParams(rows[1])).toMatchObject({ id: items[1].id, amount: "123.45",
    walletId: "wallet", type: "expense", category: "rent", date: "2026-12-16T00:00:00.000Z" });
  expect(editParams(rows[2])).toBeNull();
});

it("quarantines a previously defaulted v2 USD label and preserves revision evidence for verified rows", () => {
  expect(walletSummary([{ ...wallet, currencyCode: "USD", currencyOrigin: undefined }])).toEqual({ totals: [], excluded: 1 });
  const [row] = fixtures(1);
  const [old, current] = activityRows([{ ...row, currencyOrigin: undefined }, { ...row, revision: 7 }]);
  expect(old.currency).toBeNull();
  expect(editParams(current)?.revision).toBe("7");
});
