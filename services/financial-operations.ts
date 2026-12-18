import {
  collection,
  doc,
  DocumentReference,
  DocumentSnapshot,
  Firestore,
  getDoc,
  getDocFromServer,
  runTransaction,
  Timestamp,
  Transaction,
} from "firebase/firestore";
import { z } from "zod";
import { ResponseType, TransactionType } from "@/types";
import {
  isCloudinarySecureUrl,
  majorToMinorUnits,
  MAX_PROJECTED_MINOR,
  trustedMoney,
  minorUnitsToMajor,
  readTwoDecimalCurrencyCode,
  readMoneyMinorUnits,
} from "@/utils/money";


const walletIdSchema = z
  .string()
  .trim()
  .min(1, "Select a wallet.")
  .max(150, "Wallet identifier is too long.")
  .refine((value) => !value.includes("/"), "Invalid wallet identifier.");

const dateSchema = z
  .custom<Date | Timestamp | string>(
    (value) =>
      value instanceof Date ||
      value instanceof Timestamp ||
      typeof value === "string",
    "Enter a valid transaction date."
  )
  .refine((value) => {
    const date =
      value instanceof Timestamp
        ? value.toDate()
        : value instanceof Date
          ? value
          : new Date(value);
    return Number.isFinite(date.getTime());
  }, "Enter a valid transaction date.");

const imageSchema = z.union([
  z.string().url().refine(isCloudinarySecureUrl, "Receipt URL must be hosted securely on Cloudinary."),
  z.object({ uri: z.string().trim().min(1) }).passthrough(),
  z.null(),
]);

const expenseCategorySchema = z.enum([
  "groceries",
  "rent",
  "utilities",
  "transportation",
  "entertainment",
  "dining",
  "health",
  "insurance",
  "savings",
  "clothing",
  "personal",
  "others",
]);

export const transactionInputSchema = z
  .object({
    id: z.string().trim().min(1).max(150).optional(),
    type: z.enum(["income", "expense"]),
    amount: z
      .number()
      .finite()
      .positive("Amount must be greater than zero.")
      .refine((value) => {
        try {
          majorToMinorUnits(value);
          return true;
        } catch {
          return false;
        }
      }, "Enter an amount with no more than two decimal places."),
    amountMinorUnits: z.number().int().safe().positive().optional(),
    moneyVersion: z.number().int().optional(),
    currencyCode: z.string().regex(/^[A-Z]{3}$/).optional(),
    category: z.union([z.literal(""), expenseCategorySchema]).optional(),
    date: dateSchema,
    description: z.string().refine(text => Array.from(text).length <= 500, "Use at most 500 characters.").optional(),
    revision: z.number().int().safe().nonnegative().optional(),
    image: imageSchema.optional(),
    uid: z.string().trim().min(1).optional(),
    walletId: walletIdSchema,
  })
  .refine(
    (transaction) =>
      transaction.type !== "expense" ||
      Boolean(transaction.category),
    { message: "Choose an expense category.", path: ["category"] }
  );
// Metadata is replaceable. Never let damaged descriptive fields prevent a safe reversal.
const storedTransactionSchema = z.object({
  uid: z.string().min(1), walletId: walletIdSchema, type: z.enum(["income", "expense"]),
  amount: z.number().positive().finite(), amountMinorUnits: z.number().int().safe().positive(),
  moneyVersion: z.literal(2), currencyCode: z.string(), currencyOrigin: z.string(),
  revision: z.number().int().safe().nonnegative().default(0),
});
type StoredTransaction = z.infer<typeof storedTransactionSchema>;

function requireRevision(stored: StoredTransaction, expected?: number) {
  if (expected !== stored.revision)
    throw new Error("Transaction changed. Close this form, reopen the latest entry and review before retrying.");
}

const walletSnapshotSchema = z
  .object({
    uid: z.string().min(1),
    amount: z.number().finite(),
    totalIncome: z.number().finite(),
    totalExpenses: z.number().finite(),
    moneyVersion: z.number().int().optional(),
    currencyCode: z.string().regex(/^[A-Z]{3}$/).optional(),
    amountMinorUnits: z.number().int().safe().optional(),
    totalIncomeMinorUnits: z.number().int().safe().optional(),
    totalExpensesMinorUnits: z.number().int().safe().optional(),
    transactionCount: z.number().int().safe().nonnegative().optional(),
    deleting: z.boolean().optional(),
    currencyOrigin: z.string().optional(),
  })
  .passthrough();

type ValidTransactionInput = z.infer<typeof transactionInputSchema>;
type UploadResult = { success: boolean; data?: unknown; msg?: string };
export type UploadImage = (
  file: { uri?: string } | string,
  folderName: string
) => Promise<UploadResult>;

const getDate = (value: ValidTransactionInput["date"]): Date =>
  value instanceof Timestamp
    ? value.toDate()
    : value instanceof Date
      ? value
      : new Date(value);

const validateWallet = (
  db: Firestore,
  walletId: string,
  data: Record<string, unknown> | undefined,
  uid: string
) => {
  if (!data) throw new Error("Wallet not found.");
  const parsed = walletSnapshotSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(
      "Wallet financial data is incomplete or invalid. Review the wallet before changing transactions."
    );
  }
  if (parsed.data.uid !== uid) {
    throw new Error("You do not have permission to change this wallet.");
  }
  if (parsed.data.deleting) {
    throw new Error("This wallet is being deleted and cannot be changed.");
  }
  const amount = readMoneyMinorUnits(parsed.data, "amount", "amountMinorUnits");
  const totalIncome = readMoneyMinorUnits(
    parsed.data,
    "totalIncome",
    "totalIncomeMinorUnits"
  );
  const totalExpenses = readMoneyMinorUnits(
    parsed.data,
    "totalExpenses",
    "totalExpensesMinorUnits"
  );
  const currencyCode = readTwoDecimalCurrencyCode(parsed.data);
  if (!trustedMoney(parsed.data) || Math.max(amount, totalIncome, totalExpenses) > MAX_PROJECTED_MINOR)
    throw new Error("Wallet reconciliation required. Review the currency, totals and history.");
  if (parsed.data.amount !== minorUnitsToMajor(amount) ||
      parsed.data.totalIncome !== minorUnitsToMajor(totalIncome) ||
      parsed.data.totalExpenses !== minorUnitsToMajor(totalExpenses)) {
    throw new Error("Wallet compatibility totals do not match its version 2 amounts.");
  }
  if (amount < 0 || totalIncome < 0 || totalExpenses < 0) {
    throw new Error("Wallet financial totals are invalid. Review the wallet.");
  }
  return {
    walletId,
    ref: doc(db, "wallets", walletId),
    data: parsed.data,
    amount,
    totalIncome,
    totalExpenses,
    currencyCode,
    transactionCount: parsed.data.transactionCount,
  };
};

// Only integer minor units participate in financial deltas.
type WalletState = ReturnType<typeof validateWallet>;

// The reversed intermediate can exceed 2^53 even when both endpoints are valid.
function applyEffect(current: number, before = 0, after = 0) {
  const exact = BigInt(current) - BigInt(before) + BigInt(after);
  if (exact > BigInt(MAX_PROJECTED_MINOR) || exact < -BigInt(MAX_PROJECTED_MINOR))
    throw new Error("Wallet totals exceed the supported projection range.");
  return Number(exact);
}

const transactionEffect = (transaction: {
  type: "income" | "expense";
  amount: number;
  amountMinorUnits?: number;
  moneyVersion?: number;
}) => {
  const amount = readMoneyMinorUnits(transaction, "amount", "amountMinorUnits");
  return {
    amount: transaction.type === "income" ? amount : -amount,
    income: transaction.type === "income" ? amount : 0,
    expenses: transaction.type === "expense" ? amount : 0,
  };
};

const assertWalletOwner = (transaction: { uid?: string }, uid: string) => {
  if (transaction.uid !== uid) {
    throw new Error("You do not have permission to change this transaction.");
  }
};

const parseStoredTransaction = (
  data: Record<string, unknown>,
  id: string
): StoredTransaction => {
  const parsed = storedTransactionSchema.safeParse({ ...data, id });
  if (!parsed.success) {
    throw new Error(
      "This transaction has invalid stored data and cannot be changed safely."
    );
  }
  if (!trustedMoney(parsed.data) || parsed.data.walletId !== data.walletId || !parsed.data.currencyCode ||
      parsed.data.amountMinorUnits !== majorToMinorUnits(parsed.data.amount))
    throw new Error("Transaction reconciliation required. Review its currency and amount.");
  return parsed.data;
};

const formatError = (error: unknown): string => {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? "Invalid transaction.";
  }
  if (error instanceof Error) {
    if ("code" in error && ["unavailable", "deadline-exceeded", "aborted", "cancelled", "unknown"].includes(String(error.code)))
      return "Save status unknown. Reconnect and check wallet history before retrying.";
    if ("code" in error && error.code === "permission-denied") {
      return "You do not have permission to complete this financial change.";
    }
    return error.message;
  }
  return "Could not save the financial change. Please try again.";
};

export type FinancialTransactionDependencies = {
  runTransaction: <T>(
    db: Firestore,
    updateFunction: (transaction: Transaction) => Promise<T>
  ) => Promise<T>;
  getDoc: (reference: DocumentReference) => Promise<DocumentSnapshot>;
  wait: (milliseconds: number) => Promise<void>;
};

const defaultFinancialTransactionDependencies: FinancialTransactionDependencies =
  {
    runTransaction,
    getDoc,
    wait: (milliseconds) =>
      new Promise((resolve) => setTimeout(resolve, milliseconds)),
  };

export const runFinancialTransaction = async <T>(
  db: Firestore,
  updateFunction: (
    transaction: Transaction,
    trackRead: (snapshot: DocumentSnapshot) => void
  ) => Promise<T>,
  dependencies: FinancialTransactionDependencies =
    defaultFinancialTransactionDependencies
): Promise<T> => {
  let readSet = new Map<
    string,
    {
      ref: DocumentReference;
      exists: boolean;
      data: Record<string, unknown> | undefined;
    }
  >();
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await dependencies.runTransaction(db, async (transaction) => {
        readSet = new Map();
        return updateFunction(transaction, (snapshot) => {
          readSet.set(snapshot.ref.path, {
            ref: snapshot.ref,
            exists: snapshot.exists(),
            data: snapshot.exists() ? snapshot.data() : undefined,
          });
        });
      });
    } catch (error) {
      const isPermissionDenied =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "permission-denied";
      if (!isPermissionDenied || attempt >= 2 || readSet.size === 0) throw error;

      let aReadDocumentChanged = false;
      for (const previous of readSet.values()) {
        try {
          const current = await dependencies.getDoc(previous.ref);
          if (current.exists() !== previous.exists) {
            aReadDocumentChanged = true;
            break;
          }
          if (!current.exists() || !previous.data) continue;

          const currentData = current.data();
          const financialKeys = previous.ref.path.startsWith("wallets/")
            ? [
                "uid",
                "amount",
                "totalIncome",
                "totalExpenses",
                "amountMinorUnits",
                "totalIncomeMinorUnits",
                "totalExpensesMinorUnits",
                "moneyVersion",
                "currencyOrigin",
                "revision",
                "currencyCode",
                "transactionCount",
                "lastFinancialMutationId",
              ]
            : [
                "uid",
                "walletId",
                "type",
                "amount",
                "amountMinorUnits",
                "moneyVersion",
                "currencyOrigin",
                "revision",
                "currencyCode",
              ];
          const beforeState = JSON.stringify(
            financialKeys.map((key) => previous.data?.[key])
          );
          const currentState = JSON.stringify(
            financialKeys.map((key) => currentData[key])
          );
          if (currentState !== beforeState) {
            aReadDocumentChanged = true;
            break;
          }
        } catch {
          throw error;
        }
      }
      if (!aReadDocumentChanged) throw error;

      await dependencies.wait(25 * 2 ** attempt);
    }
  }
};

export const createTransactionId = (db: Firestore): string =>
  doc(collection(db, "transactions")).id;

export const runFinancialOperation = async (
  db: Firestore,
  uid: string,
  transactionData: Partial<TransactionType>,
  options: { submissionId?: string; uploadImage?: UploadImage } = {}
): Promise<ResponseType> => {
  let uploadedImageUrl: string | undefined;
  let uploadWasNew = false;
  try {
    if (!uid) throw new Error("Sign in before saving a transaction.");
    const inputResult = transactionInputSchema.safeParse(transactionData);
    if (!inputResult.success) throw inputResult.error;
    const input = inputResult.data;
    if (input.uid && input.uid !== uid) {
      throw new Error("Transaction owner does not match the signed-in user.");
    }

    const inputAmountMinorUnits = majorToMinorUnits(input.amount);
    if ((input.moneyVersion !== undefined && input.moneyVersion !== 2) ||
        (input.amountMinorUnits !== undefined && input.amountMinorUnits !== inputAmountMinorUnits) ||
        inputAmountMinorUnits > MAX_PROJECTED_MINOR)
      throw new Error("Unsupported or inconsistent monetary representation.");
    const verifyReplay = (prior: Record<string, unknown>) => {
      readTwoDecimalCurrencyCode(prior);
      if (prior.uid !== uid || !trustedMoney(prior as StoredTransaction) ||
          (prior.image ?? null) !== (input.image ?? null) || prior.walletId !== input.walletId ||
          prior.type !== input.type || prior.amountMinorUnits !== inputAmountMinorUnits ||
          prior.amount !== input.amount ||
          (input.currencyCode && prior.currencyCode !== input.currencyCode) ||
          prior.category !== (input.category || "") || prior.description !== (input.description || "") ||
          !(prior.date instanceof Timestamp) || prior.date.toMillis() !== getDate(input.date).getTime())
        throw new Error("Submission already used. Check the original transaction before starting another.");
    };
    const editing = Boolean(input.id);
    if (!editing && input.revision !== undefined && input.revision !== 0)
      throw new Error("New transactions must start at revision zero.");
    const transactionId = input.id ?? options.submissionId;
    if (!transactionId) {
      throw new Error("Transaction submission identifier is missing.");
    }
    if (!/^[^/]{1,150}$/.test(transactionId)) {
      throw new Error("Invalid transaction identifier.");
    }
    const transactionRef = doc(db, "transactions", transactionId);
    const tombstoneRef = doc(
      db,
      "financialOperationTombstones",
      transactionId
    );

    if (!editing) {
      // A cached replay can outlive a deletion on another client. Never acknowledge it offline.
      const priorTombstone = await getDocFromServer(tombstoneRef);
      if (priorTombstone.exists()) {
        throw new Error(
          "This transaction submission was already completed and deleted."
        );
      }
      const priorSubmission = await getDocFromServer(transactionRef);
      if (priorSubmission.exists()) {
        const priorData = priorSubmission.data();
        verifyReplay(priorData);
        return { success: true, data: { ...priorData, id: transactionId } };
      }
    }

    let image = input.image;
    if (
      image &&
      typeof image !== "string" &&
      image.uri &&
      options.uploadImage
    ) {
      const upload = await options.uploadImage(image, "transactions");
      if (!upload.success || typeof upload.data !== "string") {
        throw new Error(upload.msg || "Receipt upload failed. No financial data was changed.");
      }
      uploadedImageUrl = upload.data;
      uploadWasNew = true;
      image = uploadedImageUrl;
    } else if (image && typeof image !== "string" && image.uri) {
      throw new Error("Receipt upload is not available. No financial data was changed.");
    }

    const normalized = {
      type: input.type,
      amount: minorUnitsToMajor(inputAmountMinorUnits),
      amountMinorUnits: inputAmountMinorUnits,
      moneyVersion: 2,
      category: input.category || "",
      date: Timestamp.fromDate(getDate(input.date)),
      description: input.description || "",
      image: image ?? null,
      uid,
      walletId: input.walletId,
    };

    const updateTransaction = async (
      firestoreTransaction: Transaction,
      trackRead: (snapshot: DocumentSnapshot) => void
    ) => {
      const existingSnapshot = await firestoreTransaction.get(transactionRef);
      trackRead(existingSnapshot);
      const tombstoneSnapshot = await firestoreTransaction.get(tombstoneRef);
      trackRead(tombstoneSnapshot);
      if (tombstoneSnapshot.exists()) {
        throw new Error(
          "This transaction submission was already completed and deleted."
        );
      }
      if (editing && !existingSnapshot?.exists()) {
        throw new Error("Transaction not found.");
      }
      if (!editing && existingSnapshot.exists()) {
        const priorData = existingSnapshot.data();
        verifyReplay(priorData);
        return {
          transaction: { ...priorData, id: transactionId },
          deduplicated: true,
        };
      }

      let existing: StoredTransaction | undefined;
      if (editing && existingSnapshot.exists()) {
        existing = parseStoredTransaction(
          existingSnapshot.data(),
          transactionId
        );
        assertWalletOwner(existing, uid);
        requireRevision(existing, input.revision);
        if (existing.revision >= Number.MAX_SAFE_INTEGER) throw new Error("Transaction revision exhausted.");
      }

      const walletIds = Array.from(
        new Set([existing?.walletId, normalized.walletId].filter(Boolean))
      ) as string[];
      const walletStates = new Map<string, WalletState>();
      for (const walletId of walletIds) {
        const walletRef = doc(db, "wallets", walletId);
        const walletSnapshot = await firestoreTransaction.get(walletRef);
        trackRead(walletSnapshot);
        walletStates.set(
          walletId,
          validateWallet(
            db,
            walletId,
            walletSnapshot.exists() ? walletSnapshot.data() : undefined,
            uid
          )
        );
      }

      const oldEffect = existing ? transactionEffect(existing) : undefined;
      const destinationWallet = walletStates.get(normalized.walletId)!;
      const currencyCode =
        input.currencyCode ?? existing?.currencyCode ?? destinationWallet.currencyCode;
      readTwoDecimalCurrencyCode({ currencyCode });
      if (currencyCode !== destinationWallet.currencyCode) {
        throw new Error("Transaction currency must match the selected wallet.");
      }
      if (existing && (readTwoDecimalCurrencyCode(existing) !== currencyCode ||
          walletStates.get(existing.walletId)!.currencyCode !== currencyCode)) {
        throw new Error("Changing a transaction's currency is not supported.");
      }
      const normalizedTransaction = {
        ...normalized,
        revision: existing ? existing.revision + 1 : 0,
        currencyOrigin: existing?.currencyOrigin ?? "created-v1",
        currencyCode,
      };
      const newEffect = transactionEffect(normalizedTransaction);
      const financialChanged =
        !existing ||
        existing.walletId !== normalized.walletId ||
        existing.type !== normalized.type ||
        readMoneyMinorUnits(existing) !== inputAmountMinorUnits;

      if (!financialChanged && existing) {
        const prior = existingSnapshot.data()!;
        if (prior.description === normalized.description && prior.category === normalized.category &&
            prior.image === normalized.image && prior.date instanceof Timestamp && prior.date.isEqual(normalized.date))
          return { transaction: { ...prior, id: transactionId }, deduplicated: true };
      }
      if (financialChanged) {
        for (const walletId of walletIds) {
          const wallet = walletStates.get(walletId)!;
          const reversesOld = existing?.walletId === walletId;
          const appliesNew = normalized.walletId === walletId;
          const before = reversesOld ? oldEffect : undefined;
          const after = appliesNew ? newEffect : undefined;
          const amount = applyEffect(wallet.amount, before?.amount, after?.amount);
          const totalIncome = applyEffect(wallet.totalIncome, before?.income, after?.income);
          const totalExpenses = applyEffect(wallet.totalExpenses, before?.expenses, after?.expenses);
          const transactionCount =
            wallet.data.transactionCount === undefined
              ? undefined
              : wallet.data.transactionCount -
                (reversesOld ? 1 : 0) +
                (appliesNew ? 1 : 0);

          if (amount < 0) {
            throw new Error("Insufficient balance for this transaction.");
          }
          if (transactionCount !== undefined && transactionCount < 0) {
            throw new Error("Wallet transaction count is inconsistent.");
          }
          if (totalIncome < 0 || totalExpenses < 0) {
            throw new Error(
              "Wallet aggregates do not match this transaction. Review the wallet before editing."
            );
          }
          firestoreTransaction.update(wallet.ref, {
            amount: minorUnitsToMajor(amount),
            totalIncome: minorUnitsToMajor(totalIncome),
            totalExpenses: minorUnitsToMajor(totalExpenses),
            amountMinorUnits: amount,
            totalIncomeMinorUnits: totalIncome,
            totalExpensesMinorUnits: totalExpenses,
            moneyVersion: 2,
            currencyCode: wallet.currencyCode,
            ...(transactionCount !== undefined ? { transactionCount } : {}),
            lastFinancialMutationId: transactionId,
          });
        }
      }

      if (editing) {
        firestoreTransaction.set(transactionRef, normalizedTransaction, { merge: true });
      } else {
        firestoreTransaction.set(transactionRef, normalizedTransaction);
      }
      return {
        transaction: { ...normalizedTransaction, id: transactionId },
        deduplicated: false,
      };
    };
    const result = await runFinancialTransaction(db, updateTransaction);

    if (result.deduplicated && uploadWasNew) {
      console.error(
        "Duplicate financial submission was ignored after a receipt upload; orphan cleanup may be required."
      );
      return {
        success: true,
        msg: "This transaction was already saved. The repeated receipt upload may require cleanup.",
        data: { ...result.transaction, orphanedUpload: true },
      };
    }
    return { success: true, data: result.transaction };
  } catch (error) {
    const msg = formatError(error);
    if (uploadWasNew) {
      console.error(
        "Financial operation failed after a receipt upload; orphan cleanup may be required."
      );
      return {
        success: false,
        msg: `${msg} Check history before retrying. The uploaded receipt may require cleanup.`,
        data: { orphanedUpload: true },
      };
    }
    return { success: false, msg };
  }
};

export const runFinancialDeletion = async (
  db: Firestore,
  uid: string,
  transactionId: string,
  expectedRevision: number
): Promise<ResponseType> => {
  try {
    if (!uid) throw new Error("Sign in before deleting a transaction.");
    if (!transactionId || transactionId.includes("/")) {
      throw new Error("Invalid transaction identifier.");
    }
    const transactionRef = doc(db, "transactions", transactionId);
    const tombstoneRef = doc(
      db,
      "financialOperationTombstones",
      transactionId
    );

    const deleteTransaction = async (
      firestoreTransaction: Transaction,
      trackRead: (snapshot: DocumentSnapshot) => void
    ) => {
      const transactionSnapshot = await firestoreTransaction.get(transactionRef);
      trackRead(transactionSnapshot);
      if (!transactionSnapshot.exists()) {
        throw new Error("Transaction not found.");
      }
      const transaction = parseStoredTransaction(
        transactionSnapshot.data(),
        transactionId
      );
      assertWalletOwner(transaction, uid);
      requireRevision(transaction, expectedRevision);

      const walletRef = doc(db, "wallets", transaction.walletId);
      const walletSnapshot = await firestoreTransaction.get(walletRef);
      trackRead(walletSnapshot);
      const tombstoneSnapshot = await firestoreTransaction.get(tombstoneRef);
      trackRead(tombstoneSnapshot);
      if (tombstoneSnapshot.exists()) {
        throw new Error("This transaction has already been deleted.");
      }
      const wallet = validateWallet(
        db,
        transaction.walletId,
        walletSnapshot.exists() ? walletSnapshot.data() : undefined,
        uid
      );
      if (transaction.currencyCode !== wallet.currencyCode) throw new Error("Transaction currency does not match its wallet.");
      const effect = transactionEffect(transaction);
      const amount = applyEffect(wallet.amount, effect.amount);
      const totalIncome = applyEffect(wallet.totalIncome, effect.income);
      const totalExpenses = applyEffect(wallet.totalExpenses, effect.expenses);
      const transactionCount =
        wallet.data.transactionCount === undefined
          ? undefined
          : wallet.data.transactionCount - 1;
      if (amount < 0) {
        throw new Error(
          "Deleting this transaction would make the wallet balance negative."
        );
      }
      if (totalIncome < 0 || totalExpenses < 0) {
        throw new Error(
          "Wallet aggregates do not match this transaction. Review the wallet before deleting."
        );
      }
      if (transactionCount !== undefined && transactionCount < 0) {
        throw new Error("Wallet transaction count is inconsistent.");
      }

      firestoreTransaction.update(wallet.ref, {
        amount: minorUnitsToMajor(amount),
        totalIncome: minorUnitsToMajor(totalIncome),
        totalExpenses: minorUnitsToMajor(totalExpenses),
        amountMinorUnits: amount,
        totalIncomeMinorUnits: totalIncome,
        totalExpensesMinorUnits: totalExpenses,
        moneyVersion: 2,
        currencyCode: wallet.currencyCode,
        ...(transactionCount !== undefined ? { transactionCount } : {}),
        lastFinancialMutationId: transactionId,
      });
      firestoreTransaction.set(tombstoneRef, { uid, revision: transaction.revision });
      firestoreTransaction.delete(transactionRef);
    };
    await runFinancialTransaction(db, deleteTransaction);
    return { success: true };
  } catch (error) {
    return { success: false, msg: formatError(error) };
  }
};

export const uploadTransactionImage: UploadImage = async () => ({
  success: false, msg: "Private receipt storage is unavailable. Remove the attachment to continue.",
});
