import { describe, expect, it } from "vitest";
import { reconcileWalletData } from "../scripts/reconcile-wallets.mjs";

describe("read-only wallet reconciliation", () => {
  it("rejects unsupported v2 codes even when Intl defaults to two digits", () => {
    const wallet = {
      id: "w", uid: "u", moneyVersion: 2, currencyCode: "ZZZ",
      amount: 0, amountMinorUnits: 0, totalIncome: 0, totalIncomeMinorUnits: 0,
      totalExpenses: 0, totalExpensesMinorUnits: 0,
    };
    const report = reconcileWalletData({ wallets: [wallet], transactions: [] });
    expect(report.consistent).toBe(false);
    expect(report.wallets[0].currencyCode).toBeNull();
  });

  it("reports aggregate and known-opening-balance mismatches in minor units", () => {
    const input = {
      wallets: [
        {
          id: "wallet-a",
          uid: "owner-a",
          amount: 125,
          openingBalance: 100,
          totalIncome: 50,
          totalExpenses: 20,
        },
      ],
      transactions: [
        { id: "income-a", uid: "owner-a", walletId: "wallet-a", type: "income", amount: 30, date: "2025-01-01T00:00:00.000Z" },
        { id: "expense-a", uid: "owner-a", walletId: "wallet-a", type: "expense", amount: 10, date: "2025-01-02T00:00:00.000Z" },
      ],
    };
    const before = JSON.stringify(input);
    const report = reconcileWalletData(input);

    expect(report).toMatchObject({
      reportVersion: 3,
      readOnly: true,
      consistent: false,
      wallets: [
        {
          walletId: "wallet-a",
          transactionIncomeMinorUnits: 3000,
          storedIncomeMinorUnits: 5000,
          transactionExpenseMinorUnits: 1000,
          storedExpenseMinorUnits: 2000,
          openingBalanceKnown: true,
          balanceDifferenceMinorUnits: 500,
          differences: [
            "income_total_mismatch",
            "expense_total_mismatch",
            "balance_mismatch",
          ],
        },
      ],
    });
    expect(JSON.stringify(input)).toBe(before);
  });

  it("handles v2 cents precisely and does not infer unknown opening balances", () => {
    const report = reconcileWalletData({
      wallets: [
        {
          id: "wallet-a",
          uid: "owner-a",
          moneyVersion: 2,
          currencyCode: "INR",
          amount: 3.75,
          amountMinorUnits: 375,
          totalIncome: 0,
          totalIncomeMinorUnits: 0,
          totalExpenses: 1.25,
          totalExpensesMinorUnits: 125,
        },
      ],
      transactions: [
        {
          id: "expense-a",
          uid: "owner-a",
          walletId: "wallet-a",
          type: "expense",
          moneyVersion: 2,
          currencyCode: "INR",
          amount: 1.25,
          amountMinorUnits: 125,
          date: { seconds: 1735689600, nanoseconds: 0 },
        },
      ],
    });

    expect(report).toMatchObject({
      consistent: false,
      schemaValid: true, monetaryRepresentationValid: true, ledgerMatches: true,
      currencyConfirmed: false, openingEvidenceComplete: false,
      wallets: [
        {
          currencyCode: "INR",
          transactionExpenseMinorUnits: 125,
          openingBalanceKnown: false,
          balanceVerification: "opening_required",
          balanceDifferenceMinorUnits: null,
          differences: [],
        },
      ],
    });
  });

  it("reports missing wallets and inconsistent transaction ownership", () => {
    const report = reconcileWalletData({
      wallets: [
        {
          id: "wallet-a",
          uid: "owner-a",
          amount: 0,
          totalIncome: 0,
          totalExpenses: 0,
        },
      ],
      transactions: [
        {
          id: "foreign",
          uid: "owner-b",
          walletId: "wallet-a",
          type: "income",
          amount: 2,
          date: "2025-01-01",
        },
        {
          id: "orphan",
          uid: "owner-a",
          walletId: "missing-wallet",
          type: "expense",
          amount: 1,
          date: "2025-01-01",
        },
      ],
    });

    expect(report.issues).toEqual([
      {
        type: "transaction_owner_mismatch",
        recordId: "foreign",
        walletId: "wallet-a",
      },
      {
        type: "transaction_wallet_missing",
        recordId: "orphan",
        walletId: "missing-wallet",
      },
    ]);
  });

  it("reports malformed records, invalid owners, invalid openings and duplicates deterministically", () => {
    const data = {
      wallets: [
        { id: "duplicate", uid: "owner-a", amount: 0, totalIncome: 0, totalExpenses: 0 },
        { id: "duplicate", uid: "owner-a", amount: 0, totalIncome: 0, totalExpenses: 0 },
        {
          id: "invalid-owner",
          amount: 0,
          totalIncome: 0,
          totalExpenses: 0,
          openingBalanceMinorUnits: 1.5,
        },
      ],
      transactions: [
        { id: "bad-amount", uid: "owner-a", walletId: "duplicate", type: "income", amount: 0.001, date: "2025-01-01" },
        { id: "invalid-opening", uid: "owner-a", walletId: "invalid-owner", type: "income", amount: 0, date: "invalid" },
        null,
      ],
    };
    const first = reconcileWalletData(data);
    const second = reconcileWalletData({
      wallets: [...data.wallets].reverse(),
      transactions: [...data.transactions].reverse(),
    });

    expect(first).toEqual(second);
    expect(first.consistent).toBe(false);
    expect(first.issues.map((issue) => issue.type)).toContain("duplicate_wallet_id");
    expect(first.issues.map((issue) => issue.type)).toContain("invalid_transaction");
    expect(first.issues.map((issue) => issue.type)).toContain("invalid_transaction_record");
    expect(first.issues.map((issue) => issue.type)).toContain("invalid_opening_balance");
  });

  it("reports stored transaction-count mismatches and duplicate transaction IDs", () => {
    const report = reconcileWalletData({
      wallets: [
        {
          id: "wallet-a",
          uid: "owner-a",
          amount: 3,
          totalIncome: 3,
          totalExpenses: 0,
          transactionCount: 3,
        },
      ],
      transactions: [
        {
          id: "income-a",
          uid: "owner-a",
          walletId: "wallet-a",
          type: "income",
          amount: 1,
          date: "2025-01-01",
        },
        {
          id: "income-a",
          uid: "owner-a",
          walletId: "wallet-a",
          type: "income",
          amount: 2,
          date: "2025-01-02",
        },
      ],
    });

    expect(report.issues.map((issue) => issue.type)).toContain(
      "duplicate_transaction_id"
    );
    expect(report.wallets[0].storedTransactionCount).toBe(3);
    expect(report.wallets[0].transactionCount).toBe(1);
    expect(report.wallets[0].differences).toContain(
      "transaction_count_mismatch"
    );
  });

  it("reports a missing wallet even when its transaction is malformed", () => {
    const report = reconcileWalletData({
      wallets: [],
      transactions: [
        {
          id: "orphan-invalid",
          uid: "owner-a",
          walletId: "missing-wallet",
          type: "income",
          amount: 0,
          date: "invalid",
        },
      ],
    });

    expect(report.issues.map((issue) => issue.type)).toEqual([
      "invalid_transaction",
      "transaction_wallet_missing",
    ]);
  });

  it("rejects malformed top-level exports without changing them", () => {
    expect(() => reconcileWalletData({ wallets: {}, transactions: [] })).toThrow(
      "Input must contain wallets and transactions arrays."
    );
  });
});

it("compares complete balances exactly even when opening plus income exceeds safe integer range", () => {
  const n = 5000000000000000;
  const base = { uid: "owner", moneyVersion: 2, currencyCode: "USD", currencyOrigin: "reviewed-v1" };
  for (const delta of [0, 1]) {
    const result = reconcileWalletData({ wallets: [{ ...base, id: "w", openingBalanceMinorUnits: n + 1,
      amountMinorUnits: n + delta, amount: (n + delta) / 100, totalIncomeMinorUnits: n, totalIncome: n / 100,
      totalExpensesMinorUnits: n, totalExpenses: n / 100, transactionCount: 2 }],
      transactions: ["income", "expense"].map(type => ({ ...base, id: type, type, date: "2026-01-01",
        amount: n / 100, amountMinorUnits: n, walletId: "w" })) });
    expect(result.consistent).toBe(delta === 1);
    expect(result.wallets[0].balanceDifferenceMinorUnits).toBe(delta - 1);
  }
});

it("separates a verified schema and currency from an unverifiable opening", () => {
  const verified = { uid: "u", moneyVersion: 2, currencyCode: "USD", currencyOrigin: "reviewed-v1" };
  const report = reconcileWalletData({
    wallets: [{ ...verified, id: "w", amount: 999, amountMinorUnits: 99900, totalIncome: 5,
      totalIncomeMinorUnits: 500, totalExpenses: 0, totalExpensesMinorUnits: 0, transactionCount: 1 }],
    transactions: [{ ...verified, id: "r", walletId: "w", type: "income", amount: 5,
      amountMinorUnits: 500, date: "2026-01-01" }],
  });
  expect(report).toMatchObject({ schemaValid: true, monetaryRepresentationValid: true, currencyConfirmed: true,
    openingEvidenceComplete: false, ledgerMatches: true, consistent: false });
  expect(report.wallets[0].balanceVerification).toBe("opening_required");
});