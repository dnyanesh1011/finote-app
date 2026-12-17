import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { isSupportedCurrency, reconcileWalletData } from "./reconcile-wallets.mjs";

const plannerVersion = 2;
const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const hasOwn = (record, key) =>
  Object.prototype.hasOwnProperty.call(record, key);

const stableStringify = (value) => {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  if (!isRecord(value)) return JSON.stringify(value);
  return `{${Object.keys(value)
    .sort()
    .map(
      (key) =>
        `${JSON.stringify(key)}:${stableStringify(value[key])}`
    )
    .join(",")}}`;
};

const compareText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

const compareByStableValue = (left, right) =>
  compareText(stableStringify(left), stableStringify(right));

const asBytes = (value) =>
  Buffer.isBuffer(value) ? value : Buffer.from(value, "utf8");

const asUtf8 = (value) =>
  Buffer.isBuffer(value) || value instanceof Uint8Array
    ? Buffer.from(value).toString("utf8")
    : value;

const sha256 = (value) =>
  createHash("sha256").update(asBytes(value)).digest("hex");

const recordCounts = (data) => ({
  wallets: Array.isArray(data?.wallets) ? data.wallets.length : null,
  transactions: Array.isArray(data?.transactions)
    ? data.transactions.length
    : null,
});

const parseExport = (text) => {
  try {
    const data = JSON.parse(asUtf8(text));
    if (
      !isRecord(data) ||
      !Array.isArray(data.wallets) ||
      !Array.isArray(data.transactions)
    ) {
      return { data: null, error: "invalid_export_shape" };
    }
    return { data, error: null };
  } catch {
    return { data: null, error: "invalid_json" };
  }
};

export const verifyBackupPair = (sourceText, backupText) => {
  const sourceHash = sha256(sourceText);
  const backupHash = sha256(backupText);
  const source = parseExport(sourceText);
  const backup = parseExport(backupText);
  const sourceCounts = source.data ? recordCounts(source.data) : null;
  const backupCounts = backup.data ? recordCounts(backup.data) : null;
  const issues = [];

  if (source.error) issues.push({ type: `source_${source.error}` });
  if (backup.error) issues.push({ type: `backup_${backup.error}` });
  if (sourceHash !== backupHash) {
    issues.push({ type: "backup_checksum_mismatch" });
  }
  if (
    sourceCounts &&
    backupCounts &&
    stableStringify(sourceCounts) !== stableStringify(backupCounts)
  ) {
    issues.push({ type: "backup_record_count_mismatch" });
  }

  return {
    verified: issues.length === 0,
    sourceSha256: sourceHash,
    backupSha256: backupHash,
    sourceCounts,
    backupCounts,
    issues,
  };
};

export const restoreVerifiedBackup = (sourceText, backupText) => {
  const verification = verifyBackupPair(sourceText, backupText);
  if (!verification.verified) {
    return { success: false, verification, data: null };
  }
  return {
    success: true,
    verification,
    data: JSON.parse(asUtf8(backupText)),
  };
};

const validId = (value) =>
  typeof value === "string" && value.trim().length > 0 && !value.includes("/");

const isValidDate = (value) => {
  if (value instanceof Date) return Number.isFinite(value.getTime());
  if (typeof value === "string") {
    return value.trim().length > 0 && Number.isFinite(Date.parse(value));
  }
  if (!isRecord(value)) return false;
  const seconds = value.seconds ?? value._seconds;
  const nanoseconds = value.nanoseconds ?? value._nanoseconds ?? 0;
  return (
    Number.isSafeInteger(seconds) &&
    Number.isInteger(nanoseconds) &&
    nanoseconds >= 0 &&
    nanoseconds < 1_000_000_000
  );
};

const legacyAmountToMinor = (value, positive) => {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < (positive ? 1 : 0)
  ) {
    return null;
  }
  const minorUnits = value * 100;
  return Number.isSafeInteger(minorUnits) && minorUnits <= 7036874417766399 ? minorUnits : null;
};

const validV2Money = (record, amountKeys) =>
  record.moneyVersion === 2 &&
  amountKeys.every(([majorKey, minorKey, positive]) => {
    const minor = record[minorKey];
    return (
      Number.isSafeInteger(minor) &&
      minor >= (positive ? 1 : 0) &&
      record[majorKey] === minor / 100
    );
  });

const sortRecords = (records) =>
  [...records].sort((left, right) =>
    compareText(stableStringify(left), stableStringify(right))
  );

const validateApprovals = (approvals, wallets, addIssue) => {
  if (approvals === undefined || approvals === null) return new Map();
  if (!isRecord(approvals) || approvals.version !== 2 || !isRecord(approvals.wallets)) {
    addIssue("invalid_currency_approvals");
    return new Map();
  }

  const walletsById = new Map(
    wallets
      .filter((wallet) => isRecord(wallet) && validId(wallet.id))
      .map((wallet) => [wallet.id, wallet])
  );
  const approved = new Map();
  for (const [walletId, entry] of Object.entries(approvals.wallets).sort(
    ([left], [right]) => compareText(left, right)
  )) {
    const wallet = walletsById.get(walletId);
    if (!wallet) {
      addIssue("approval_wallet_not_found", walletId, walletId);
      continue;
    }
    const allowedKeys = new Set([
      "ownerUid",
      "currencyCode",
      "approvedAt",
      "approvalReference",
      "overrideStoredCurrency",
      "transactionCurrencies",
    ]);
    if (
      !isRecord(entry) ||
      Object.keys(entry).some((key) => !allowedKeys.has(key)) ||
      !isRecord(entry.transactionCurrencies) ||
      !validId(entry.ownerUid) ||
      entry.ownerUid !== wallet.uid ||
      !isSupportedCurrency(entry.currencyCode) ||
      typeof entry.approvedAt !== "string" ||
      !Number.isFinite(Date.parse(entry.approvedAt)) ||
      typeof entry.approvalReference !== "string" ||
      !entry.approvalReference.trim() ||
      (entry.overrideStoredCurrency !== undefined &&
        typeof entry.overrideStoredCurrency !== "boolean")
    ) {
      addIssue("invalid_or_unverified_currency_approval", walletId, walletId);
      continue;
    }
    approved.set(walletId, entry);
  }
  return approved;
};

const summarizeReconciliation = (reconciliation) => ({
  consistent: reconciliation.consistent,
  schemaValid: reconciliation.schemaValid,
  monetaryRepresentationValid: reconciliation.monetaryRepresentationValid,
  currencyConfirmed: reconciliation.currencyConfirmed,
  openingEvidenceComplete: reconciliation.openingEvidenceComplete,
  ledgerMatches: reconciliation.ledgerMatches,
  walletCount: reconciliation.wallets.length,
  issueCount: reconciliation.issues.length,
  issues: reconciliation.issues,
  walletsWithDifferences: reconciliation.wallets
    .filter((wallet) => wallet.differences.length > 0)
    .map((wallet) => ({
      walletId: wallet.walletId,
      differences: wallet.differences,
    })),
  currencyConfirmations: reconciliation.currencyConfirmations,
});

const hasFinancialDiscrepancies = (reconciliation) =>
  reconciliation.issues.length > 0 ||
  reconciliation.wallets.some((wallet) => wallet.differences.length > 0);

export const createMoneyMigrationPlan = ({
  sourceText, backupText, approvals, ...detached
}) => {
  const copy = value => typeof value === "string" || value instanceof Uint8Array ? Buffer.from(value) : Buffer.alloc(0);
  const bytes = copy(sourceText);
  const backup = copy(backupText);
  const backupVerification = verifyBackupPair(bytes, backup);
  const source = parseExport(bytes).data;
  const blockingIssues = [];
  if (hasOwn(detached, "source") || hasOwn(detached, "backupVerification"))
    blockingIssues.push({ type: "detached_verification_forbidden" });
  const currencyConfirmationsRequired = [];
  const addIssue = (type, recordId = null, walletId = null) =>
    blockingIssues.push({ type, recordId, walletId });

  if (
    !isRecord(source) ||
    !Array.isArray(source.wallets) ||
    !Array.isArray(source.transactions)
  ) {
    return {
      report: {
        plannerVersion,
        mode: "offline-dry-run",
        status: "blocked",
        backup: backupVerification ?? null,
        recordCounts: null,
        currencyConfirmationsRequired: [],
        sourceReconciliation: null,
        plannedReconciliation: null,
        blockingIssues: [{ type: "invalid_export_shape" }],
      },
      migratedData: null,
    };
  }

  const sourceReconciliation = reconcileWalletData(source);
  const walletsById = new Map();
  const duplicatedWalletIds = new Set();
  for (const wallet of source.wallets) {
    if (!isRecord(wallet) || !validId(wallet.id)) continue;
    if (walletsById.has(wallet.id)) duplicatedWalletIds.add(wallet.id);
    walletsById.set(wallet.id, wallet);
  }
  if (approvals && (!backupVerification?.sourceSha256 || approvals.sourceSha256 !== backupVerification.sourceSha256))
    addIssue("approval_snapshot_mismatch");
  const approvedCurrencies = validateApprovals(
    approvals,
    source.wallets,
    addIssue
  );
  const unknownOpenings = new Set(sourceReconciliation.wallets.filter(w => !w.openingBalanceKnown).map(w => w.walletId));
  for (const walletId of unknownOpenings) addIssue("verified_opening_required", walletId, walletId);
  const versionedRows = new Set(source.transactions.filter(t => t?.moneyVersion === 2).map(t => t.id));
  for (const item of sourceReconciliation.currencyConfirmations) {
    const versioned = item.recordType === "wallet" ? walletsById.get(item.recordId)?.moneyVersion === 2 :
      versionedRows.has(item.recordId);
    if (versioned) addIssue("v2_provenance_review_required", item.recordId, item.walletId);
  }
  const approvedRows = new Map();
  for (const [walletId, approval] of approvedCurrencies) {
    approvedRows.set(walletId, new Set(Object.keys(approval.transactionCurrencies)));
    const wallet = walletsById.get(walletId);
    if (
      wallet?.moneyVersion === 2 &&
      wallet.currencyCode !== approval.currencyCode
    ) {
      addIssue("approval_conflicts_with_v2_wallet", walletId, walletId);
    }
  }

  if (!backupVerification?.verified) {
    addIssue("verified_backup_required");
    for (const issue of backupVerification?.issues ?? []) {
      addIssue(issue.type);
    }
  }

  for (const wallet of source.wallets) {
    if (!isRecord(wallet)) {
      addIssue("invalid_wallet_record");
      continue;
    }
    if (!validId(wallet.id) || !validId(wallet.uid)) {
      addIssue("invalid_wallet_identity", wallet.id ?? null, wallet.id ?? null);
      continue;
    }
    if (duplicatedWalletIds.has(wallet.id)) {
      addIssue("duplicate_wallet_id", wallet.id, wallet.id);
      continue;
    }
    if (wallet.moneyVersion !== undefined && ![1, 2].includes(wallet.moneyVersion)) {
      addIssue("unsupported_money_version", wallet.id, wallet.id);
      continue;
    }
    if (
      wallet.moneyVersion !== 2 &&
      [
        "amountMinorUnits",
        "totalIncomeMinorUnits",
        "totalExpensesMinorUnits",
      ].some((key) => hasOwn(wallet, key))
    ) {
      addIssue("legacy_wallet_has_v2_fields", wallet.id, wallet.id);
    }

    if (wallet.moneyVersion === 2) {
      if (
        !validV2Money(wallet, [
          ["amount", "amountMinorUnits", false],
          ["totalIncome", "totalIncomeMinorUnits", false],
          ["totalExpenses", "totalExpensesMinorUnits", false],
        ]) ||
        !isSupportedCurrency(wallet.currencyCode)
      ) {
        addIssue("invalid_v2_wallet", wallet.id, wallet.id);
      }
      continue;
    }

    const approval = approvedCurrencies.get(wallet.id);
    if (!approval) {
      currencyConfirmationsRequired.push({
        recordType: "wallet",
        recordId: wallet.id,
        walletId: wallet.id,
        reason: "owner_currency_confirmation_required",
      });
    } else if (
      wallet.currencyCode != null &&
      wallet.currencyCode !== approval.currencyCode &&
      !approval.overrideStoredCurrency
    ) {
      currencyConfirmationsRequired.push({
        recordType: "wallet",
        recordId: wallet.id,
        walletId: wallet.id,
        reason: "stored_currency_override_requires_explicit_approval",
      });
    }
    if (
      legacyAmountToMinor(wallet.amount, false) === null ||
      legacyAmountToMinor(wallet.totalIncome, false) === null ||
      legacyAmountToMinor(wallet.totalExpenses, false) === null
    ) {
      addIssue("invalid_legacy_wallet_amount", wallet.id, wallet.id);
    }
    if (
      wallet.currencyCode != null &&
      !isSupportedCurrency(wallet.currencyCode)
    ) {
      addIssue("unsupported_stored_wallet_currency", wallet.id, wallet.id);
    }
  }

  const transactionIds = new Set();
  const storedCurrencies = new Map();
  for (const transaction of source.transactions) {
    if (!isRecord(transaction)) {
      addIssue("invalid_transaction_record");
      continue;
    }
    const transactionId = validId(transaction.id) ? transaction.id : null;
    const walletId = validId(transaction.walletId) ? transaction.walletId : null;
    if (!transactionId || !validId(transaction.uid)) {
      addIssue("invalid_transaction_identity", transactionId, walletId);
      continue;
    }
    if (transactionIds.has(transactionId)) {
      addIssue("duplicate_transaction_id", transactionId, walletId);
      continue;
    }
    transactionIds.add(transactionId);
    const wallet = walletsById.get(walletId);
    if (!wallet) {
      addIssue("transaction_wallet_missing", transactionId, walletId);
      continue;
    }
    if (wallet.uid !== transaction.uid) {
      addIssue("transaction_owner_mismatch", transactionId, walletId);
      continue;
    }
    if (
      !["income", "expense"].includes(transaction.type) ||
      !isValidDate(transaction.date)
    ) {
      addIssue("invalid_transaction_fields", transactionId, walletId);
      continue;
    }
    if (transaction.moneyVersion !== undefined && ![1, 2].includes(transaction.moneyVersion)) {
      addIssue("unsupported_money_version", transactionId, walletId);
      continue;
    }
    if (
      transaction.moneyVersion !== 2 &&
      hasOwn(transaction, "amountMinorUnits")
    ) {
      addIssue("legacy_transaction_has_v2_fields", transactionId, walletId);
    }

    if (transaction.currencyCode != null) {
      const previous = storedCurrencies.get(walletId) ?? wallet.currencyCode;
      if (previous != null && previous !== transaction.currencyCode)
        addIssue("conflicting_stored_currencies", transactionId, walletId);
      storedCurrencies.set(walletId, transaction.currencyCode);
    }
    if (transaction.moneyVersion === 2) {
      if (
        !validV2Money(transaction, [["amount", "amountMinorUnits", true]]) ||
        !isSupportedCurrency(transaction.currencyCode)
      ) {
        addIssue("invalid_v2_transaction", transactionId, walletId);
      }
      continue;
    }

    const approval = approvedCurrencies.get(walletId);
    if (!approval || !approvedRows.get(walletId).delete(transactionId) ||
        approval.transactionCurrencies[transactionId] !== approval.currencyCode) {
      currencyConfirmationsRequired.push({
        recordType: "transaction",
        recordId: transactionId,
        walletId,
        reason: "owner_currency_confirmation_required",
      });
    } else if (
      transaction.currencyCode != null &&
      transaction.currencyCode !== approval.currencyCode &&
      !approval.overrideStoredCurrency
    ) {
      currencyConfirmationsRequired.push({
        recordType: "transaction",
        recordId: transactionId,
        walletId,
        reason: "stored_currency_override_requires_explicit_approval",
      });
    }
    if (legacyAmountToMinor(transaction.amount, true) === null) {
      addIssue("invalid_legacy_transaction_amount", transactionId, walletId);
    }
    if (
      wallet.moneyVersion === 2 &&
      approval &&
      wallet.currencyCode !== approval.currencyCode
    ) {
      addIssue("approval_conflicts_with_v2_wallet", transactionId, walletId);
    }
    if (
      transaction.currencyCode != null &&
      !isSupportedCurrency(transaction.currencyCode)
    ) {
      addIssue("unsupported_stored_transaction_currency", transactionId, walletId);
    }
  }

  for (const walletId of approvedCurrencies.keys()) {
    if (approvedRows.get(walletId).size) addIssue("unknown_transaction_approval", walletId, walletId);
    if (duplicatedWalletIds.has(walletId)) {
      addIssue("approval_targets_ambiguous_wallet", walletId, walletId);
    }
  }

  const sourceHasFinancialDiscrepancies =
    hasFinancialDiscrepancies(sourceReconciliation);
  if (sourceHasFinancialDiscrepancies) {
    addIssue("source_reconciliation_not_clean");
  }
  blockingIssues.sort(compareByStableValue);
  currencyConfirmationsRequired.sort(compareByStableValue);

  let migratedData = null;
  let plannedReconciliation = null;
  if (
    blockingIssues.length === 0 &&
    currencyConfirmationsRequired.length === 0
  ) {
    const migratedWallets = source.wallets.map((wallet) => {
      if (wallet.moneyVersion === 2) return { ...wallet };
      const approval = approvedCurrencies.get(wallet.id);
      return {
        ...wallet,
        amountMinorUnits: legacyAmountToMinor(wallet.amount, false),
        totalIncomeMinorUnits: legacyAmountToMinor(wallet.totalIncome, false),
        totalExpensesMinorUnits: legacyAmountToMinor(wallet.totalExpenses, false),
        moneyVersion: 2,
        currencyOrigin: "reviewed-v1",
        currencyCode: approval.currencyCode,
      };
    });
    const migratedTransactions = source.transactions.map((transaction) => {
      if (transaction.moneyVersion === 2) return { ...transaction };
      const approval = approvedCurrencies.get(transaction.walletId);
      return {
        ...transaction,
        revision: 0,
        amountMinorUnits: legacyAmountToMinor(transaction.amount, true),
        moneyVersion: 2,
        currencyOrigin: "reviewed-v1",
        currencyCode:
          approval.transactionCurrencies[transaction.id],
      };
    });

    migratedData = {
      ...source,
      wallets: sortRecords(migratedWallets),
      transactions: sortRecords(migratedTransactions),
    };
    plannedReconciliation = reconcileWalletData(migratedData);
    if (hasFinancialDiscrepancies(plannedReconciliation)) {
      addIssue("planned_reconciliation_not_clean");
      blockingIssues.sort(compareByStableValue);
      migratedData = null;
    }
  }

  const ready =
    blockingIssues.length === 0 &&
    currencyConfirmationsRequired.length === 0 &&
    migratedData !== null &&
    plannedReconciliation?.consistent === true;
  return {
    report: {
      plannerVersion,
      mode: "offline-dry-run",
      status: ready ? "ready" : "blocked",
      backup: backupVerification ?? null,
      recordCounts: {
        source: recordCounts(source),
        planned: migratedData ? recordCounts(migratedData) : null,
      },
      currencyConfirmationsRequired,
      sourceReconciliation: summarizeReconciliation(sourceReconciliation),
      plannedReconciliation: plannedReconciliation
        ? summarizeReconciliation(plannedReconciliation)
        : null,
      blockingIssues,
    },
    migratedData: ready ? migratedData : null,
  };
};

const parseArguments = (args) => {
  const options = {};
  const allowed = new Set([
    "--source",
    "--backup",
    "--approvals",
    "--output",
    "--report",
  ]);
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    if (!allowed.has(flag) || options[flag] !== undefined || !args[index + 1]) {
      throw new Error("Invalid arguments. Run with --source and --backup.");
    }
    options[flag] = args[index + 1];
    index += 1;
  }
  if (!options["--source"] || !options["--backup"]) {
    throw new Error("Both --source and --backup are required.");
  }
  return options;
};

const writeNewFile = async (path, content) => {
  await writeFile(path, content, { encoding: "utf8", flag: "wx" });
};

const main = async () => {
  const options = parseArguments(process.argv.slice(2));
  const sourceText = await readFile(options["--source"]);
  const backupText = await readFile(options["--backup"]);
  const approvalText = options["--approvals"]
    ? await readFile(options["--approvals"], "utf8")
    : undefined;
  let approvals;
  if (approvalText !== undefined) approvals = JSON.parse(approvalText);
  const { report, migratedData } = createMoneyMigrationPlan({
    sourceText, backupText, approvals,
  });
  const reportText = `${JSON.stringify(report, null, 2)}\n`;
  if (options["--report"]) await writeNewFile(options["--report"], reportText);
  if (options["--output"] && migratedData) {
    await writeNewFile(
      options["--output"],
      `${stableStringify(migratedData)}\n`
    );
  }
  process.stdout.write(reportText);
  if (report.status !== "ready") process.exitCode = 1;
};

if (process.argv[1]?.endsWith("plan-money-migration.mjs")) {
  main().catch((error) => {
    console.error(
      error instanceof Error ? error.message : "Migration planning failed."
    );
    process.exitCode = 2;
  });
}
