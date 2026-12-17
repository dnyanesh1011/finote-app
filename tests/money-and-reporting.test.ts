import { describe, expect, it } from "vitest";
import {
  formatChartAxisCurrency,
  formatCurrency,
  majorToMinorUnits,
  normalizeDecimalInput,
  readMoneyMinorUnits,
  readTwoDecimalCurrencyCode,
} from "../utils/money";
import { groupTransactionsByPeriod } from "../utils/transaction-statistics";
import {
  getUtcReportingRange,
  utcDateKey,
  utcMonthKey,
} from "../utils/reporting-date";

describe("versioned monetary values", () => {
  it("converts decimals to safe integer minor units without rounding", () => {
    expect(majorToMinorUnits(12.3)).toBe(1230);
    expect(majorToMinorUnits(0.01)).toBe(1);
    expect(() => majorToMinorUnits(1.001)).toThrow(
      "Enter an amount with no more than two decimal places."
    );
    expect(() =>
      readMoneyMinorUnits({
        moneyVersion: 2, currencyOrigin: "created-v1",
        amountMinorUnits: 1.5,
      })
    ).toThrow("Invalid amountMinorUnits in version 2 money record.");
    expect(
      readMoneyMinorUnits({ amount: 12, moneyVersion: 1 })
    ).toBe(1200);
  });

  it("formats INR using en-IN grouping and compact chart axis values", () => {
    expect(formatCurrency(123456.78, "INR")).toContain("1,23,456.78");
    expect(formatChartAxisCurrency(1250000, "INR")).toContain("L");
    expect(formatCurrency(12.5, "USD")).toContain("12.50");
    expect(() => readTwoDecimalCurrencyCode({ currencyCode: "CZK" })).toThrow(
      "Currency CZK is not enabled for financial records."
    );
  });

  it("normalizes decimal keypad input using either common decimal separator", () => {
    expect(normalizeDecimalInput("12.34")).toBe("12.34");
    expect(normalizeDecimalInput("12,34")).toBe("12.34");
    const overPrecision = normalizeDecimalInput("12,345");
    expect(overPrecision).toBe("12.345");
    expect(() => majorToMinorUnits(Number(overPrecision))).toThrow(
      "Enter an amount with no more than two decimal places."
    );
  });
});

describe("UTC reporting calendar", () => {
  it("uses UTC week boundaries across local midnight and year transitions", () => {
    const now = new Date("2025-01-01T00:15:00+05:30");
    const range = getUtcReportingRange("weekly", now);
    expect(utcDateKey(range.start)).toBe("2024-12-25");
    expect(utcDateKey(range.endExclusive)).toBe("2025-01-01");
  });

  it("uses calendar-month boundaries across leap years and month ends", () => {
    const range = getUtcReportingRange(
      "monthly",
      new Date("2024-03-31T23:59:59Z")
    );
    expect(utcMonthKey(range.start)).toBe("2023-04");
    expect(utcMonthKey(new Date(range.endExclusive.getTime() - 1))).toBe(
      "2024-03"
    );
    expect(range.endExclusive.toISOString()).toBe("2024-04-01T00:00:00.000Z");
  });

  it("groups transactions consistently at UTC date, month, year and leap-day edges", () => {
    const transactions = [
      {
        id: "before-midnight",
        type: "income",
        amount: 1.25,
        amountMinorUnits: 125,
        moneyVersion: 2, currencyOrigin: "created-v1",
        currencyCode: "INR",
        date: new Date("2024-02-29T23:59:59Z"),
        walletId: "wallet-a",
      },
      {
        id: "after-midnight",
        type: "expense",
        amount: 0.25,
        amountMinorUnits: 25,
        moneyVersion: 2, currencyOrigin: "created-v1",
        currencyCode: "INR",
        date: new Date("2024-03-01T00:00:00Z"),
        walletId: "wallet-a",
      },
      {
        id: "new-year",
        type: "income",
        amount: 2,
        amountMinorUnits: 200,
        moneyVersion: 2, currencyOrigin: "created-v1",
        currencyCode: "INR",
        date: new Date("2025-01-01T00:00:00Z"),
        walletId: "wallet-a",
      },
    ] as const;
    const monthly = groupTransactionsByPeriod(
      [...transactions],
      "monthly",
      new Date("2024-03-31T23:59:59Z")
    );
    const leapMonth = monthly.stats.find((item) => item.label === "Feb 24");
    const march = monthly.stats.find((item) => item.label === "Mar 24");
    expect(leapMonth?.income).toBe(1.25);
    expect(march?.expense).toBe(0.25);
    expect(monthly.transactions.map((transaction) => transaction.id)).toEqual([
      "before-midnight",
      "after-midnight",
    ]);

    const yearly = groupTransactionsByPeriod(
      [...transactions],
      "yearly",
      new Date("2025-01-01T00:00:00Z")
    );
    expect(yearly.stats[0].income).toBe(1.25);
    expect(yearly.stats[1].income).toBe(2);
  });

  it("refuses to combine currencies in one chart", () => {
    expect(() =>
      groupTransactionsByPeriod(
        [
          {
            type: "income",
            amount: 1,
            date: new Date("2024-01-01T00:00:00Z"),
            walletId: "wallet-a",
            currencyCode: "USD",
            moneyVersion: 2, currencyOrigin: "created-v1",
            amountMinorUnits: 100,
          },
          {
            type: "income",
            amount: 1,
            date: new Date("2024-01-02T00:00:00Z"),
            walletId: "wallet-b",
            currencyCode: "INR",
            moneyVersion: 2, currencyOrigin: "created-v1",
            amountMinorUnits: 100,
          },
        ],
        "weekly",
        new Date("2024-01-02T00:00:00Z")
      )
    ).toThrow("Statistics cannot combine transactions in different currencies.");
  });
});
