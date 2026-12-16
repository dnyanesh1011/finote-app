import {
  collection,
  doc,
  DocumentReference,
  DocumentSnapshot,
  Firestore,
  getDoc,
  runTransaction,
  Timestamp,
  Transaction,
} from "firebase/firestore";
import { z } from "zod";
import { ResponseType, TransactionType } from "@/types";
import {
  LEGACY_CURRENCY_CODE,
  isCloudinarySecureUrl,
  majorToMinorUnits,
  minorUnitsToMajor,
  readTwoDecimalCurrencyCode,
  readMoneyMinorUnits,
} from "@/utils/money";
import { uploadFileToCloudinary } from "./images-service";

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
    description: z.string().max(500).optional(),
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
const storedTransactionSchema = transactionInputSchema.passthrough();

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
  if (
    parsed.data.moneyVersion === 2 &&
    (parsed.data.amount !== minorUnitsToMajor(amount) ||
      parsed.data.totalIncome !== minorUnitsToMajor(totalIncome) ||
      parsed.data.totalExpenses !== minorUnitsToMajor(totalExpenses))
  ) {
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

// Keep monetary storage in existing major units; integer minor units avoid
// floating-point drift while applying wallet deltas.
type WalletState = ReturnType<typeof validateWallet>;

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
): ValidTransactionInput => {
  const parsed = storedTransactionSchema.safeParse({ ...data, id });
  if (!parsed.success) {
    throw new Error(
      "This transaction has invalid stored data and cannot be changed safely."
    );
  }
  return parsed.data;
};

const formatError = (error: unknown): string => {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? "Invalid transaction.";
  }
  if (error instanceof Error) {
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

    const editing = Boolean(input.id);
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
      const priorTombstone = await getDoc(tombstoneRef);
      if (priorTombstone.exists()) {
        throw new Error(
          "This transaction submission was already completed and deleted."
        );
      }
      const priorSubmission = await getDoc(transactionRef);
      if (priorSubmission.exists()) {
        const priorData = priorSubmission.data();
        if (priorData.uid !== uid) {
          throw new Error("Transaction submission identifier is already in use.");
        }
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

    const inputAmountMinorUnits = majorToMinorUnits(input.amount);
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
        if (priorData.uid !== uid) {
          throw new Error("Transaction submission identifier is already in use.");
        }
        return {
          transaction: { ...priorData, id: transactionId },
          deduplicated: true,
        };
      }

      let existing: ValidTransactionInput | undefined;
      if (editing && existingSnapshot.exists()) {
        existing = parseStoredTransaction(
          existingSnapshot.data(),
          transactionId
        );
        assertWalletOwner(existing, uid);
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
      if (existing && readTwoDecimalCurrencyCode(existing) !== currencyCode) {
        throw new Error("Changing a transaction's currency is not supported.");
      }
      const normalizedTransaction = {
        ...normalized,
        currencyCode,
      };
      const newEffect = transactionEffect(normalizedTransaction);
      const financialChanged =
        !existing ||
        existing.moneyVersion !== 2 ||
        existing.walletId !== normalized.walletId ||
        existing.type !== normalized.type ||
        readMoneyMinorUnits(existing) !== inputAmountMinorUnits;

      if (financialChanged) {
        for (const walletId of walletIds) {
          const wallet = walletStates.get(walletId)!;
          const reversesOld = existing?.walletId === walletId;
          const appliesNew = normalized.walletId === walletId;
          const amount =
            wallet.amount -
            (reversesOld ? oldEffect!.amount : 0) +
            (appliesNew ? newEffect.amount : 0);
          const totalIncome =
            wallet.totalIncome -
            (reversesOld ? oldEffect!.income : 0) +
            (appliesNew ? newEffect.income : 0);
          const totalExpenses =
            wallet.totalExpenses -
            (reversesOld ? oldEffect!.expenses : 0) +
            (appliesNew ? newEffect.expenses : 0);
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
        msg: `${msg} The financial data was not changed; the uploaded receipt may require cleanup.`,
        data: { orphanedUpload: true },
      };
    }
    return { success: false, msg };
  }
};

export const runFinancialDeletion = async (
  db: Firestore,
  uid: string,
  transactionId: string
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
      const effect = transactionEffect(transaction);
      const amount = wallet.amount - effect.amount;
      const totalIncome = wallet.totalIncome - effect.income;
      const totalExpenses = wallet.totalExpenses - effect.expenses;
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
      firestoreTransaction.set(tombstoneRef, { uid });
      firestoreTransaction.delete(transactionRef);
    };
    await runFinancialTransaction(db, deleteTransaction);
    return { success: true };
  } catch (error) {
    return { success: false, msg: formatError(error) };
  }
};

export const uploadTransactionImage: UploadImage = (image, folderName) =>
  uploadFileToCloudinary(image, folderName);

export const isValidWalletId = (value: string): boolean =>
  walletIdSchema.safeParse(value).success;
