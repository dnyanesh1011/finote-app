import { expect, it } from "vitest";
import { Timestamp } from "firebase/firestore";
import { ledgerFixtures, instant } from "../dev/ledger-fixtures";
import { partition, report } from "../utils/analytics";
import { domain, portions, savingsLabel, yearMonths } from "../utils/chart-series";

it("anchors the monetary scale at zero and keeps negative crossings linear", () => {
  const signed = domain([-200, 0, 600]);
  expect([-200, 0, 200, 600].map(signed.position)).toEqual([1, 0.75, 0.5, 0]);
  expect(domain([0, 0]).position(0)).toBe(0.5);
  expect(domain([1]).ticks).toEqual([1, 0]);
  expect(domain([1, 2, 4]).position(1)).toBe(0.75);
  expect(domain([-5, -10]).position(-5)).toBe(0.5);
});

it("shows category shares without giving tiny nonzero slices a misleading zero", () => {
  expect(portions({ categories: [], expense: 0 })).toEqual([]);
  const slices = portions({ categories: [["rent", 7500], ["health", 2500]], expense: 10000 });
  expect(slices.map(s => [s.start, s.fraction, s.percent])).toEqual([[0, 0.75, "75.0%"], [0.75, 0.25, "25.0%"]]);
  expect(portions({ categories: [["rent", 9999], ["health", 1]], expense: 10000 }).map(s => s.percent))
    .toEqual([">99.9%", "<0.1%"]);
});

it("distinguishes unavailable, negative, zero and the verified lab savings rate", () => {
  const { data } = ledgerFixtures(1);
  const base = data[0];
  const rate = (income: number, expense: number) => savingsLabel(report([
    ...(income ? [{ ...base, amountMinorUnits: income }] : []),
    { ...base, type: "expense", amountMinorUnits: expense },
  ], "weekly", instant)!);
  expect(rate(0, 1)).toBe("Unavailable");
  expect(rate(50, 125)).toBe("-150.0%");
  expect(rate(100, 100)).toBe("0.0%");
  expect(rate(2300000, 30000)).toBe("98.7%");
});

it("zooms the all-years UTC report into monthly detail without crossing years", () => {
  const { data } = ledgerFixtures(1);
  const rows = ["2025-12-31T23:59:59.999Z", "2026-01-01T00:00:00Z", "2026-12-31T23:59:59Z"]
    .map((stamp, i) => ({ ...data[0], id: String(i), date: Timestamp.fromDate(new Date(stamp)) }));
  const yearly = report(rows, "yearly", instant)!;
  expect(yearly.buckets.map(b => b.incomeMinorUnits)).toEqual([100000, 200000]);
  for (const b of yearly.buckets) {
    const months = yearMonths(rows, b.key);
    expect(months).toHaveLength(12);
    expect(months.every(m => m.key.startsWith(b.key + "-"))).toBe(true);
    expect(months.reduce((total, m) => total + m.incomeMinorUnits, 0)).toBe(b.incomeMinorUnits);
  }
});

it("keeps confirmed wallet and currency partitions isolated in a thousand-row report", () => {
  const { data, wallets } = ledgerFixtures(1000);
  const { groups, excluded } = partition(data, wallets, "yearly", instant);
  expect(excluded).toBe(250);
  expect(groups.get("USD")).toHaveLength(250);
  const one = groups.get("INR")!.filter(row => row.walletId === wallets[0].id);
  expect(one).toHaveLength(250);
  const months = yearMonths(one, "2026");
  expect(months.reduce((net, b) => net + b.incomeMinorUnits - b.expenseMinorUnits, 0))
    .toBe(report(one, "yearly", instant)?.net);
});
