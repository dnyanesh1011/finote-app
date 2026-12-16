import { readFile } from "node:fs/promises";

const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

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

const majorToMinor = (value) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return null;
  }
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.toString());
  if (!match) return null;
  const result =
    Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(result) ? result : null;
};

const readMinorUnits = (record, majorKey, minorKey) => {
  if (record.moneyVersion === 2) {
    return Number.isSafeInteger(record[minorKey]) && record[minorKey] >= 0
      ? record[minorKey]
      : null;
  }
  const value = record[majorKey];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return null;
  }
  const minorUnits = value * 100;
  return Number.isSafeInteger(minorUnits) ? minorUnits : null;
};

const supportedCurrencies = new Set([
  "USD",
  "INR",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "NZD",
  "CHF",
  "SGD",
  "AED",
  "BDT",
  "BRL",
  "CNY",
  "MXN",
  "NOK",
  "PKR",
  "PLN",
  "SAR",
  "SEK",
  "ZAR",
]);

export const isSupportedCurrency = (value) => {
  if (typeof value !== "string" || !supportedCurrencies.has(value)) {
    return false;
  }
  try {
    return (
      new Intl.NumberFormat(value === "INR" ? "en-IN" : "en-US", {
        style: "currency",
        currency: value,
      }).resolvedOptions().maximumFractionDigits === 2
    );
  } catch {
    return false;
  }
};

const currencyOf = ({ currencyCode }) =>
  isSupportedCurrency(currencyCode) ? currencyCode : null;

const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (!isRecord(value)) return JSON.stringify(value);
  const keys = Object.keys(value).sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    .join(",")}}`;
};

const compareText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

const compareByStableKeys = (left, right) =>
  compareText(stableStringify(left), stableStringify(right));

export const reconcileWalletData = ({ wallets, transactions }) => {
  if (!Array.isArray(wallets) || !Array.isArray(transactions)) {
    throw new Error("Input must contain wallets and transactions arrays.");
  }

  const issues = [];
  const reportableWallets = [];
  const walletsById = new Map();
  const totalsByWallet = new Map();
  const seenTransactionIds = new Set();
  const currencyConfirmations = [];
  const walletsRequiringCurrencyConfirmation = new Set();
  const addIssue = (type, recordId = null, walletId = null) =>
    issues.push({ type, recordId, walletId });

  for (const wallet of [...wallets].sort(compareByStableKeys)) {
    if (!isRecord(wallet)) {
      addIssue("invalid_wallet_record");
      continue;
    }
    const walletId =
      typeof wallet.id === "string" && wallet.id.trim() ? wallet.id : null;
    if (!walletId) {
      addIssue("invalid_wallet_id");
      continue;
    }
    if (walletsById.has(walletId)) {
      addIssue("duplicate_wallet_id", walletId, walletId);
      walletsById.set(walletId, null);
      continue;
    }

    const uid = typeof wallet.uid === "string" && wallet.uid.trim()
      ? wallet.uid
      : null;
    const currencyCode = currencyOf(wallet);
    const hasCurrencyCode =
      wallet.currencyCode !== undefined && wallet.currencyCode !== null;
    const amountMinorUnits = readMinorUnits(wallet, "amount", "amountMinorUnits");
    const incomeMinorUnits = readMinorUnits(
      wallet,
      "totalIncome",
      "totalIncomeMinorUnits"
    );
    const expenseMinorUnits = readMinorUnits(
      wallet,
      "totalExpenses",
      "totalExpensesMinorUnits"
    );
    const invalidFields = [];
    if (!uid) invalidFields.push("owner");
    if (
      !currencyCode &&
      (hasCurrencyCode || wallet.moneyVersion === 2)
    ) {
      invalidFields.push("currency");
    }
    if (
      wallet.moneyVersion !== undefined &&
      ![1, 2].includes(wallet.moneyVersion)
    ) {
      invalidFields.push("money_version");
    }
    if (wallet.moneyVersion !== 2) {
      walletsRequiringCurrencyConfirmation.add(walletId);
      currencyConfirmations.push({
        recordType: "wallet",
        recordId: walletId,
        walletId,
      });
    }
    if (
      wallet.transactionCount !== undefined &&
      (!Number.isSafeInteger(wallet.transactionCount) || wallet.transactionCount < 0)
    ) {
      invalidFields.push("transaction_count");
    }
    if (
      amountMinorUnits === null ||
      incomeMinorUnits === null ||
      expenseMinorUnits === null
    ) {
      invalidFields.push("financial_totals");
    }
    if (wallet.moneyVersion === 2) {
      if (
        wallet.amount !== amountMinorUnits / 100 ||
        wallet.totalIncome !== incomeMinorUnits / 100 ||
        wallet.totalExpenses !== expenseMinorUnits / 100
      ) {
        invalidFields.push("compatibility_totals");
      }
    }
    if (invalidFields.length) {
      addIssue("invalid_wallet_record", walletId, walletId);
    }

    const hasMajor = wallet.openingBalance !== undefined;
    const hasMinor = wallet.openingBalanceMinorUnits !== undefined;
    const majorAsMinor = hasMajor ? majorToMinor(wallet.openingBalance) : null;
    let openingBalanceMinorUnits = hasMinor
      ? wallet.openingBalanceMinorUnits
      : majorAsMinor;
    if (
      (hasMajor || hasMinor) &&
      (!Number.isSafeInteger(openingBalanceMinorUnits) ||
        openingBalanceMinorUnits < 0 ||
        (hasMajor && majorAsMinor !== openingBalanceMinorUnits))
    ) {
      openingBalanceMinorUnits = null;
      addIssue("invalid_opening_balance", walletId, walletId);
    }
    if (
      wallet.openingBalanceCurrencyCode !== undefined &&
      wallet.openingBalanceCurrencyCode !== currencyCode
    ) {
      addIssue("opening_balance_currency_mismatch", walletId, walletId);
      invalidFields.push("opening_balance_currency");
    }

    const entry = {
      walletId,
      uid,
      currencyCode,
      amountMinorUnits,
      incomeMinorUnits,
      expenseMinorUnits,
      openingBalanceMinorUnits,
      invalidFields,
      transactionIncomeMinorUnits: 0,
      transactionExpenseMinorUnits: 0,
      transactionCount: 0,
      storedTransactionCount:
        Number.isSafeInteger(wallet.transactionCount) &&
        wallet.transactionCount >= 0
          ? wallet.transactionCount
          : null,
    };
    reportableWallets.push(entry);
    walletsById.set(walletId, entry);
    totalsByWallet.set(walletId, entry);
  }

  for (const transaction of [...transactions].sort(compareByStableKeys)) {
    const transactionId =
      isRecord(transaction) && typeof transaction.id === "string"
        ? transaction.id
        : null;
    if (!isRecord(transaction)) {
      addIssue("invalid_transaction_record");
      continue;
    }
    if (transactionId && seenTransactionIds.has(transactionId)) {
      addIssue("duplicate_transaction_id", transactionId);
      continue;
    }
    if (transactionId) seenTransactionIds.add(transactionId);
    const walletId =
      typeof transaction.walletId === "string" && transaction.walletId.trim()
        ? transaction.walletId
        : null;
    const uid =
      typeof transaction.uid === "string" && transaction.uid.trim()
        ? transaction.uid
        : null;
    const currencyCode = currencyOf(transaction);
    const hasCurrencyCode =
      transaction.currencyCode !== undefined &&
      transaction.currencyCode !== null;
    if (transaction.moneyVersion !== 2) {
      if (walletId) {
        walletsRequiringCurrencyConfirmation.add(walletId);
      }
      currencyConfirmations.push({
        recordType: "transaction",
        recordId: transactionId,
        walletId,
      });
    }
    const amountMinorUnits = readMinorUnits(
      transaction,
      "amount",
      "amountMinorUnits"
    );
    if (
      !transactionId ||
      !walletId ||
      !uid ||
      (transaction.moneyVersion !== undefined &&
        ![1, 2].includes(transaction.moneyVersion)) ||
      (!currencyCode &&
        (hasCurrencyCode || transaction.moneyVersion === 2)) ||
      amountMinorUnits === null ||
      amountMinorUnits <= 0 ||
      !isValidDate(transaction.date) ||
      !["income", "expense"].includes(transaction.type)
    ) {
      addIssue("invalid_transaction", transactionId, walletId);
      if (walletId && !walletsById.has(walletId)) {
        addIssue("transaction_wallet_missing", transactionId, walletId);
      }
      continue;
    }
    if (
      transaction.moneyVersion === 2 &&
      transaction.amount !== amountMinorUnits / 100
    ) {
      addIssue("invalid_transaction", transactionId, walletId);
      continue;
    }

    const wallet = walletsById.get(walletId);
    if (wallet === undefined) {
      addIssue("transaction_wallet_missing", transactionId, walletId);
      continue;
    }
    if (wallet === null || wallet.invalidFields.length > 0) {
      addIssue("transaction_wallet_invalid", transactionId, walletId);
      continue;
    }
    if (wallet.uid !== uid) {
      addIssue("transaction_owner_mismatch", transactionId, walletId);
      continue;
    }
    if (wallet.currencyCode !== currencyCode) {
      addIssue("transaction_currency_mismatch", transactionId, walletId);
      continue;
    }

    const field =
      transaction.type === "income"
        ? "transactionIncomeMinorUnits"
        : "transactionExpenseMinorUnits";
    const total = wallet[field] + amountMinorUnits;
    if (!Number.isSafeInteger(total)) {
      addIssue("transaction_total_overflow", transactionId, walletId);
      continue;
    }
    wallet[field] = total;
    wallet.transactionCount += 1;
  }

  const walletReports = reportableWallets
    .map((wallet) => {
      const differences = [];
      if (wallet.invalidFields.length) {
        differences.push("stored_wallet_invalid");
      } else {
        if (wallet.incomeMinorUnits !== wallet.transactionIncomeMinorUnits) {
          differences.push("income_total_mismatch");
        }
        if (wallet.expenseMinorUnits !== wallet.transactionExpenseMinorUnits) {
          differences.push("expense_total_mismatch");
        }
        if (
          wallet.storedTransactionCount !== null &&
          wallet.storedTransactionCount !== wallet.transactionCount
        ) {
          differences.push("transaction_count_mismatch");
        }
        if (wallet.openingBalanceMinorUnits !== null) {
          const expectedBalance =
            wallet.openingBalanceMinorUnits +
            wallet.transactionIncomeMinorUnits -
            wallet.transactionExpenseMinorUnits;
          if (!Number.isSafeInteger(expectedBalance)) {
            differences.push("expected_balance_overflow");
          } else if (wallet.amountMinorUnits !== expectedBalance) {
            differences.push("balance_mismatch");
          }
        }
      }
      return {
        walletId: wallet.walletId,
        currencyCode: wallet.currencyCode,
        currencyConfirmationRequired:
          walletsRequiringCurrencyConfirmation.has(wallet.walletId),
        transactionCount: wallet.transactionCount,
        transactionIncomeMinorUnits: wallet.transactionIncomeMinorUnits,
        storedIncomeMinorUnits: wallet.incomeMinorUnits,
        transactionExpenseMinorUnits: wallet.transactionExpenseMinorUnits,
        storedExpenseMinorUnits: wallet.expenseMinorUnits,
        openingBalanceKnown: wallet.openingBalanceMinorUnits !== null,
        openingBalanceMinorUnits: wallet.openingBalanceMinorUnits,
        storedBalanceMinorUnits: wallet.amountMinorUnits,
        balanceDifferenceMinorUnits:
          wallet.openingBalanceMinorUnits !== null &&
          wallet.amountMinorUnits !== null &&
          Number.isSafeInteger(
            wallet.openingBalanceMinorUnits +
              wallet.transactionIncomeMinorUnits -
              wallet.transactionExpenseMinorUnits
          )
            ? wallet.amountMinorUnits -
              (wallet.openingBalanceMinorUnits +
                wallet.transactionIncomeMinorUnits -
                wallet.transactionExpenseMinorUnits)
            : null,
        storedTransactionCount: wallet.storedTransactionCount,
        transactionCountKnown: wallet.storedTransactionCount !== null,
        transactionCountMismatch:
          wallet.storedTransactionCount === null
            ? null
            : wallet.storedTransactionCount !== wallet.transactionCount,
        differences,
        consistent: differences.length === 0,
      };
    })
    .sort((left, right) => compareText(left.walletId, right.walletId));

  issues.sort(compareByStableKeys);
  currencyConfirmations.sort(compareByStableKeys);
  return {
    reportVersion: 3,
    readOnly: true,
    reportingUnit: "integer minor units",
    wallets: walletReports,
    issues,
    currencyConfirmations,
    consistent:
      issues.length === 0 &&
      currencyConfirmations.length === 0 &&
      walletReports.every((wallet) => wallet.consistent),
  };
};

if (process.argv[1]?.endsWith("reconcile-wallets.mjs")) {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error("Usage: node scripts/reconcile-wallets.mjs <local-export.json>");
    process.exitCode = 2;
  } else {
    try {
      const source = JSON.parse(await readFile(inputPath, "utf8"));
      const report = reconcileWalletData(source);
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
      if (!report.consistent) process.exitCode = 1;
    } catch (error) {
      console.error(
        error instanceof Error
          ? error.message
          : "Could not read reconciliation input."
      );
      process.exitCode = 2;
    }
  }
}
