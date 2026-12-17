export function isSupportedCurrency(value: unknown): boolean;
export function reconcileWalletData(input: unknown): {
  reportVersion: 3;
  schemaValid: boolean;
  monetaryRepresentationValid: boolean;
  currencyConfirmed: boolean;
  openingEvidenceComplete: boolean;
  ledgerMatches: boolean;
  readOnly: true;
  reportingUnit: "integer minor units";
  wallets: Array<{
    walletId: string;
    currencyCode: string | null;
    currencyConfirmationRequired: boolean;
    transactionCount: number;
    transactionIncomeMinorUnits: number;
    storedIncomeMinorUnits: number | null;
    transactionExpenseMinorUnits: number;
    storedExpenseMinorUnits: number | null;
    currencyConfirmed: boolean;
    ledgerMatches: boolean;
    balanceVerification: "opening_required" | "matched" | "review_required";
    openingBalanceKnown: boolean;
    openingBalanceMinorUnits: number | null;
    storedBalanceMinorUnits: number | null;
    balanceDifferenceMinorUnits: number | null;
    storedTransactionCount: number | null;
    transactionCountKnown: boolean;
    transactionCountMismatch: boolean | null;
    differences: string[];
    consistent: boolean;
  }>;
  issues: Array<{
    type: string;
    recordId: string | null;
    walletId: string | null;
  }>;
  currencyConfirmations: Array<{
    recordType: "wallet" | "transaction";
    recordId: string | null;
    walletId: string | null;
  }>;
  consistent: boolean;
};
