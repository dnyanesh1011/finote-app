import { expect, it } from "vitest";
import { Timestamp } from "firebase/firestore";
import { ledgerFixtures, instant } from "../dev/ledger-fixtures";
import { historyFor, partition, report, walletCurrency } from "../utils/analytics";
import { activityRows, walletSummary } from "../utils/dashboard";
import { amountText } from "../components/ui/amount";
import { getUtcReportingRange } from "../utils/reporting-date";

it.each([0, 10, 100, 1000])("prepares wallet and report fixtures for %i rows", count => {
  const { wallets, data } = ledgerFixtures(count);
  const start = performance.now();
  const totals = walletSummary(wallets);
  const history = historyFor(data, wallets[0]);
  const { groups, excluded } = partition(data, wallets, "weekly", instant);
  const results = [...groups.values()].map(items => report(items, "weekly", instant));
  console.info("Wallet and report preparation", count, (performance.now() - start).toFixed(2), "ms");
  expect(history).toHaveLength(Math.ceil(count / 4));
  expect(totals?.totals.map(t => t.currency)).toEqual(["INR", "USD"]);
  expect(totals?.excluded).toBe(1);
  // The 1,000-row series crosses the inclusive Dec 10 UTC start.
  const visible = data.filter(t => t.date >= new Date("2026-12-10T00:00:00Z"));
  expect(excluded).toBe(visible.filter(t => t.moneyVersion === 1).length);
  expect([...groups.values()].flat().length + excluded).toBe(visible.length);
  expect(results).toHaveLength(count ? 2 : 0);
  expect(results.every(result => result && result.buckets.length === 7)).toBe(true);
});

it("excludes missing, foreign, legacy, unsupported and mismatched wallet currencies", () => {
  const { data, wallets } = ledgerFixtures(10);
  const t = data[0];
  const inputs = [t, { ...t, uid: "other" }, { ...t, walletId: "unknown" },
    { ...t, currencyCode: "USD" }, { ...t, moneyVersion: 1 }, data[3]];
  expect(partition(inputs, wallets, "weekly", instant).excluded).toBe(5);
  expect(walletCurrency({ ...wallets[0], currencyCode: "ZZZ" })).toBeNull();
  expect(historyFor(inputs, wallets[0])).toHaveLength(3);
  expect(report([t, data[1]], "weekly", instant)).toBeNull();
  expect(report([data[3]], "weekly", instant)).toBeNull();
  expect(ledgerFixtures(10, "empty").wallets).toEqual([]);
});

it("agrees with Home at Kolkata midnight and the UTC year boundary", () => {
  const { data, wallets } = ledgerFixtures(1);
  const now = new Date("2027-01-01T00:00:00Z");
  const items = ["2027-01-01T00:00:00+05:30", "2027-01-01T05:30:00+05:30"]
    .map((d, i) => ({ ...data[0], id: String(i), date: Timestamp.fromDate(new Date(d)) }));
  const sorted = historyFor(items, wallets[0]);
  expect(activityRows(sorted).map(t => t.heading)).toEqual(["Jan 1, 2027", "Dec 31, 2026"]);
  expect(report(items, "yearly", now)?.buckets.map(b => b.key)).toEqual(["2026", "2027"]);
  expect(report(items, "weekly", now)?.buckets.slice(-2).map(b => b.incomeMinorUnits)).toEqual([100000, 100000]);
});

it.each(["weekly", "monthly", "yearly"] as const)("uses exclusive UTC end for %s", period => {
  const { data, wallets } = ledgerFixtures(1);
  const end = getUtcReportingRange(period, instant).endExclusive.getTime();
  const items = [end - 1, end].map(ms => ({ ...data[0], date: new Date(ms) }));
  expect(partition(items, wallets, period, instant).groups.get("INR")).toHaveLength(1);
  expect(report(items, period, instant)?.income).toBe(100000);
});

it("handles exact amounts, categories, net outflow and undefined savings", () => {
  const { data } = ledgerFixtures(1);
  const income = { ...data[0], amountMinorUnits: 12500 };
  const rent = { ...income, type: "expense", category: "rent", amountMinorUnits: 10000 };
  expect(report([income, rent], "weekly", instant)).toMatchObject({
    net: 2500, savings: "20.0%", categories: [["rent", 10000]],
  });
  expect(report([rent], "weekly", instant)).toMatchObject({ net: -10000, savings: null });
  expect(report([income, rent, rent], "weekly", instant)).toMatchObject({ net: -7500, savings: null });
  expect(report([income], "weekly", instant)?.savings).toBe("100.0%");
  const large = { ...income, amountMinorUnits: Number.MAX_SAFE_INTEGER };
  expect(amountText({ currency: "USD", minor: report([large], "weekly", instant)!.net }))
    .toBe("USD 90,071,992,547,409.91");
  expect(report([large, income], "weekly", instant)).toBeNull();
});
