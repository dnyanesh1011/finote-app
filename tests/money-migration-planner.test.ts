import { describe, expect, it } from "vitest";
import {
  createMoneyMigrationPlan,
  restoreVerifiedBackup,
  verifyBackupPair,
} from "../scripts/plan-money-migration.mjs";
import { reconcileWalletData } from "../scripts/reconcile-wallets.mjs";

type LegacyExport = {
  wallets: {
    id: string;
    uid: string;
    amount: number;
    openingBalance: number;
    totalIncome: number;
    totalExpenses: number;
    transactionCount: number;
    currencyCode?: string;
  }[];
  transactions: {
    id: string;
    uid: string;
    walletId: string;
    type: "income" | "expense";
    amount: number;
    date: string;
    currencyCode?: string;
  }[];
};

const legacyExport = (): LegacyExport => ({
  wallets: [
    {
      id: "wallet-a",
      uid: "owner-a",
      amount: 25,
      openingBalance: 20,
      totalIncome: 10,
      totalExpenses: 5,
      transactionCount: 2,
    },
  ],
  transactions: [
    {
      id: "income-a",
      uid: "owner-a",
      walletId: "wallet-a",
      type: "income",
      amount: 10,
      date: "2025-01-01T00:00:00.000Z",
    },
    {
      id: "expense-a",
      uid: "owner-a",
      walletId: "wallet-a",
      type: "expense",
      amount: 5,
      date: "2025-01-02T00:00:00.000Z",
    },
  ],
});

const approvals = (overrides: Record<string, unknown> = {}) => ({
  version: 2,
  wallets: {
    "wallet-a": {
      ownerUid: "owner-a",
      transactionCurrencies: { "income-a": "INR", "expense-a": "INR" },
      currencyCode: "INR",
      approvedAt: "2026-12-01T00:00:00.000Z",
      approvalReference: "owner-confirmation-01",
      ...overrides,
    },
  },
});

const makePlan = (source: unknown, currencyApprovals: unknown = approvals()) => {
  const sourceText = JSON.stringify(source, null, 2);
  return createMoneyMigrationPlan({
    sourceText, backupText: sourceText,
    approvals: currencyApprovals ? { sourceSha256: verifyBackupPair(sourceText, sourceText).sourceSha256,
      ...currencyApprovals } : null,
  });
};

describe("offline money migration planner", () => {
  it.each([2001, -1])("blocks conflicting or invalid opening cents %i", (minor) => {
    const source = legacyExport();
    Object.assign(source.wallets[0], { openingBalanceMinorUnits: minor });
    const plan = makePlan(source);
    expect(plan.report.sourceReconciliation?.issues).toContainEqual(
      expect.objectContaining({ type: "invalid_opening_balance" })
    );
    expect(plan.migratedData).toBeNull();
  });

  it("reports every unconfirmed legacy wallet and transaction without assuming USD", () => {
    const source = legacyExport();
    const report = reconcileWalletData(source);
    const plan = makePlan(source, null);

    expect(report.wallets[0].currencyCode).toBeNull();
    expect(report.currencyConfirmations).toHaveLength(3);
    expect(report.wallets[0].currencyConfirmationRequired).toBe(true);
    expect(plan.report.status).toBe("blocked");
    expect(plan.report.currencyConfirmationsRequired).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ recordType: "wallet", recordId: "wallet-a" }),
        expect.objectContaining({ recordType: "transaction", recordId: "income-a" }),
        expect.objectContaining({ recordType: "transaction", recordId: "expense-a" }),
      ])
    );
    expect(plan.migratedData).toBeNull();
  });

  it("plans exact v2 minor units only after matching owner currency approval", () => {
    const source = legacyExport();
    const before = JSON.stringify(source);
    const plan = makePlan(source);

    expect(plan.report.status).toBe("ready");
    expect(plan.report.backup).toMatchObject({
      verified: true,
      sourceCounts: { wallets: 1, transactions: 2 },
    });
    expect(plan.report.sourceReconciliation).toMatchObject({
      consistent: false,
      currencyConfirmations: expect.any(Array),
    });
    expect(plan.report.plannedReconciliation).toMatchObject({
      consistent: true,
      currencyConfirmations: [],
    });
    expect(plan.migratedData).toMatchObject({
      wallets: [
        {
          moneyVersion: 2,
          currencyCode: "INR",
          amount: 25,
          amountMinorUnits: 2500,
          totalIncomeMinorUnits: 1000,
          totalExpensesMinorUnits: 500,
        },
      ],
      transactions: [
        {
          amount: 10,
          amountMinorUnits: 1000,
          moneyVersion: 2,
          currencyCode: "INR",
        },
        {
          amount: 5,
          amountMinorUnits: 500,
          moneyVersion: 2,
          currencyCode: "INR",
        },
      ],
    });
    expect(JSON.stringify(source)).toBe(before);
  });

  it("blocks missing, stale or contradictory per-record evidence and unknown openings", () => {
    const source = legacyExport();
    for (const transactionCurrencies of [{}, { "income-a": "INR", "expense-a": "USD" },
      { "income-a": "INR", "expense-a": "INR", ghost: "INR" }])
      expect(makePlan(source, approvals({ transactionCurrencies })).migratedData).toBeNull();
    expect(makePlan(source, { ...approvals(), version: 1 }).migratedData).toBeNull();
    expect(makePlan(source, { ...approvals(), sourceSha256: "wrong" }).migratedData).toBeNull();
    Reflect.deleteProperty(source.wallets[0], "openingBalance");
    expect(makePlan(source).migratedData).toBeNull();
  });

  it("requires explicit approval to replace a legacy stored currency", () => {
    const source = legacyExport();
    source.wallets[0].currencyCode = "USD";
    source.transactions.forEach((transaction) => {
      transaction.currencyCode = "USD";
    });

    const unapproved = makePlan(source, approvals({ currencyCode: "INR" }));
    expect(unapproved.report.status).toBe("blocked");
    expect(unapproved.report.currencyConfirmationsRequired.length).toBeGreaterThan(0);

    const approved = makePlan(
      source,
      approvals({ currencyCode: "INR", overrideStoredCurrency: true })
    );
    expect(approved.report.status).toBe("ready");
    expect(approved.migratedData).toMatchObject({
      wallets: [expect.objectContaining({ currencyCode: "INR" })],
    });
  });

  it("blocks mismatched owner approvals and non-two-decimal currencies", () => {
    const wrongOwner = makePlan(
      legacyExport(),
      approvals({ ownerUid: "owner-b" })
    );
    const unsupportedCurrency = makePlan(
      legacyExport(),
      approvals({ currencyCode: "JPY" })
    );

    expect(wrongOwner.report.status).toBe("blocked");
    expect(wrongOwner.report.blockingIssues).toContainEqual(
      expect.objectContaining({
        type: "invalid_or_unverified_currency_approval",
      })
    );
    expect(unsupportedCurrency.report.status).toBe("blocked");
    expect(unsupportedCurrency.report.blockingIssues).toContainEqual(
      expect.objectContaining({
        type: "invalid_or_unverified_currency_approval",
      })
    );
  });

  it("blocks an unclean reconciliation instead of rewriting financial totals", () => {
    const source = legacyExport();
    source.wallets[0].totalIncome = 11;
    const plan = makePlan(source);

    expect(plan.report.status).toBe("blocked");
    expect(plan.migratedData).toBeNull();
    expect(plan.report.blockingIssues).toContainEqual(
      expect.objectContaining({ type: "source_reconciliation_not_clean" })
    );
  });

  it("verifies exact backup hashes and counts and restores synthetic data", () => {
    const source = legacyExport();
    const sourceText = JSON.stringify(source, null, 2);
    const verified = verifyBackupPair(sourceText, sourceText);
    const mismatch = verifyBackupPair(
      sourceText,
      JSON.stringify({ wallets: [], transactions: [] })
    );
    const restored = restoreVerifiedBackup(sourceText, sourceText);

    expect(verified.verified).toBe(true);
    expect(verified.sourceSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(verified.sourceSha256).toBe(verified.backupSha256);
    expect(verified.sourceCounts).toEqual({ wallets: 1, transactions: 2 });
    expect(mismatch.verified).toBe(false);
    expect(mismatch.issues.map((issue) => issue.type)).toContain(
      "backup_checksum_mismatch"
    );
    expect(mismatch.issues.map((issue) => issue.type)).toContain(
      "backup_record_count_mismatch"
    );
    expect(restored).toMatchObject({ success: true, data: source });
  });

  it("is deterministic and idempotent on an already migrated snapshot", () => {
    const source = legacyExport();
    const first = makePlan(source);
    const second = makePlan({
      wallets: [...source.wallets].reverse(),
      transactions: [...source.transactions].reverse(),
    });
    expect(first.migratedData).toEqual(second.migratedData);
    expect(first.report).toEqual(makePlan(source).report);

    const migrated = first.migratedData;
    const serialized = JSON.stringify(migrated);
    const rerun = makePlan(migrated, null);
    expect(rerun.report.status).toBe("ready");
    expect(rerun.migratedData).toEqual(migrated);
    expect(JSON.stringify(rerun.migratedData)).toBe(serialized);
  });
});

it("binds planning to actual source and backup bytes even when detached objects are supplied", () => {
  const original = legacyExport();
  const sourceText = JSON.stringify(original);
  const proof = verifyBackupPair(sourceText, sourceText);
  const evidence = { ...approvals(), sourceSha256: proof.sourceSha256 };
  const data = { sourceText, backupText: sourceText, approvals: evidence };
  expect(createMoneyMigrationPlan(data).report.status).toBe("ready");
  original.transactions[0].amount += 5;
  original.wallets[0].amount += 5;
  original.wallets[0].totalIncome += 5;
  const changed = JSON.stringify(original);
  const detached = { ...data, source: original, backupVerification: proof };
  for (const input of [detached, { ...data, backupText: changed }, { ...data, sourceText: changed },
    { ...data, sourceText: changed, backupText: changed }, { ...data, sourceText: sourceText + " ", backupText: sourceText + " " }])
    expect(createMoneyMigrationPlan(input).migratedData).toBeNull();
});

it("blocks unresolved v2 provenance and unknown openings even with no legacy approvals", () => {
  const plan = makePlan(legacyExport());
  const source = JSON.parse(JSON.stringify(plan.migratedData));
  delete source.wallets[0].openingBalance;
  expect(makePlan(source, null).report.blockingIssues).toContainEqual(expect.objectContaining({ type: "verified_opening_required" }));
  source.wallets[0].openingBalance = 20;
  delete source.transactions[0].currencyOrigin;
  expect(makePlan(source, null).report.blockingIssues).toContainEqual(expect.objectContaining({ type: "v2_provenance_review_required" }));
});

it("rejects a detached approval and verification after the export identity changes", () => {
  const original = legacyExport();
  const sourceText = JSON.stringify(original);
  const proof = verifyBackupPair(sourceText, sourceText);
  original.transactions[0].id = "other";
  const updated = JSON.stringify(original);
  const invalid = createMoneyMigrationPlan({ sourceText: updated, backupText: updated,
    approvals: { ...approvals(), sourceSha256: proof.sourceSha256 } });
  expect(invalid.report.status).toBe("blocked");
  expect(invalid.report.blockingIssues.map(i => i.type)).toContain("approval_snapshot_mismatch");
  expect(invalid.report.blockingIssues.map(i => i.type)).toContain("unknown_transaction_approval");
});