type RecordCounts = {
  wallets: number;
  transactions: number;
};

type ReconciliationSummary = {
  consistent: boolean;
  walletCount: number;
  issueCount: number;
  issues: Array<{
    type: string;
    recordId: string | null;
    walletId: string | null;
  }>;
  walletsWithDifferences: Array<{
    walletId: string;
    differences: string[];
  }>;
  currencyConfirmations: Array<{
    recordType: "wallet" | "transaction";
    recordId: string | null;
    walletId: string | null;
  }>;
};

export function verifyBackupPair(
  sourceText: string | Uint8Array,
  backupText: string | Uint8Array
): {
  verified: boolean;
  sourceSha256: string;
  backupSha256: string;
  sourceCounts: RecordCounts | null;
  backupCounts: RecordCounts | null;
  issues: Array<{ type: string }>;
};

export function restoreVerifiedBackup(
  sourceText: string | Uint8Array,
  backupText: string | Uint8Array
): {
  success: boolean;
  verification: ReturnType<typeof verifyBackupPair>;
  data: unknown;
};

export function createMoneyMigrationPlan(input: {
  source: unknown;
  approvals?: unknown;
  backupVerification?: ReturnType<typeof verifyBackupPair>;
}): {
  report: {
    plannerVersion: number;
    mode: string;
    status: "ready" | "blocked";
    backup: ReturnType<typeof verifyBackupPair> | null;
    recordCounts: {
      source: RecordCounts;
      planned: RecordCounts | null;
    } | null;
    currencyConfirmationsRequired: Array<{
      recordType: "wallet" | "transaction";
      recordId: string;
      walletId: string;
      reason: string;
    }>;
    sourceReconciliation: ReconciliationSummary | null;
    plannedReconciliation: ReconciliationSummary | null;
    blockingIssues: Array<{
      type: string;
      recordId?: string | null;
      walletId?: string | null;
    }>;
  };
  migratedData: unknown;
};
