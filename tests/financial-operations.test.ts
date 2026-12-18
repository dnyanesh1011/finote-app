import { activityRows, walletSummary, type Activity } from "../utils/dashboard";
import { historyFor, partition, report, type Wallet } from "../utils/analytics";
import { dateRange, transactionCsv } from "../utils/utilities";
import { amountText } from "../components/ui/amount";
import { readFile } from "node:fs/promises";
import {
  vi,
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import {
  assertFails,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import type {
  Firestore as ModularFirestore,
  DocumentReference,
  DocumentSnapshot,
  Transaction,
} from "firebase/firestore";
import {
  collection,
  deleteDoc,
  disableNetwork,
  enableNetwork,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  FinancialTransactionDependencies,
  runFinancialDeletion,
  runFinancialOperation,
  runFinancialTransaction,
  UploadImage,
} from "../services/financial-operations";
import { runWalletDeletion } from "../services/wallet-operations";
import { ensureUserProfile } from "../services/user-profile";

const projectId = "demo-finote";
let testEnvironment: RulesTestEnvironment;

const ownerDb = () =>
  testEnvironment
    .authenticatedContext("owner-a")
    .firestore() as unknown as ModularFirestore;

const seedWallet = async (
  id: string,
  values: Partial<{
    uid: string;
    amount: number;
    totalIncome: number;
    totalExpenses: number;
    transactionCount: number;
    legacy: boolean;
  }> = {}
) => {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const wallet = {
      uid: values.uid ?? "owner-a",
      name: id,
      ...(values.legacy ? {} : { moneyVersion: 2, currencyOrigin: "reviewed-v1", currencyCode: "USD",
        amountMinorUnits: Math.round((values.amount ?? 0) * 100),
        totalIncomeMinorUnits: Math.round((values.totalIncome ?? 0) * 100),
        totalExpensesMinorUnits: Math.round((values.totalExpenses ?? 0) * 100) }),
      image: "https://res.cloudinary.com/test/image/upload/wallet.png",
      amount: values.amount ?? 0,
      totalIncome: values.totalIncome ?? 0,
      totalExpenses: values.totalExpenses ?? 0,
      created: new Date(),
      ...(values.transactionCount !== undefined
        ? { transactionCount: values.transactionCount }
        : {}),
    };
    await context.firestore().doc(`wallets/${id}`).set(wallet);
  });
};

const seedTransaction = async (
  id: string,
  values: {
    uid?: string;
    walletId?: string;
    type?: "income" | "expense";
    amount?: number;
    category?: string;
  }
) => {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore();
    await firestore.doc(`transactions/${id}`).set({
      uid: values.uid ?? "owner-a",
      walletId: values.walletId ?? "wallet-a",
      type: values.type ?? "expense",
      amount: values.amount ?? 0,
      moneyVersion: 2, currencyOrigin: "reviewed-v1", currencyCode: "USD", amountMinorUnits: (values.amount ?? 0) * 100,
      category: values.category ?? "groceries",
      date: new Date("2026-01-15T12:00:00.000Z"),
      description: "",
      image: null,
    });
    const walletRef = firestore.doc(`wallets/${values.walletId ?? "wallet-a"}`);
    const wallet = await walletRef.get();
    if (Number.isSafeInteger(wallet.data()?.transactionCount)) {
      await walletRef.update({
        transactionCount: wallet.data()!.transactionCount + 1,
      });
    }
  });
};

const input = (
  values: Partial<{
    type: "income" | "expense";
    amount: number;
    category: string;
    walletId: string;
    date: Date;
    image: { uri: string } | string | null;
    id: string;
    revision: number;
    uid: string;
  }> = {}
) => ({
  type: values.type ?? "income",
  amount: values.amount ?? 20,
  category: values.category ?? "",
  walletId: values.walletId ?? "wallet-a",
  date: values.date ?? new Date("2026-01-15T12:00:00.000Z"),
  image: values.image ?? null,
  ...(values.id ? { id: values.id, revision: values.revision ?? 0 } : {}),
  ...(values.uid ? { uid: values.uid } : {}),
});

const create = (
  db: ReturnType<typeof ownerDb>,
  transactionData: ReturnType<typeof input>,
  submissionId: string,
  uploadImage?: UploadImage
) =>
  runFinancialOperation(db, "owner-a", transactionData, {
    submissionId,
    uploadImage,
  });

const readWallet = async (id = "wallet-a") =>
  (await getDoc(doc(ownerDb(), "wallets", id))).data();

beforeAll(async () => {
  const rules = await readFile("firestore.rules", "utf8");
  testEnvironment = await initializeTestEnvironment({
    projectId,
    firestore: { rules },
  });
});

beforeEach(async () => {
  await testEnvironment.clearFirestore();
});

afterAll(async () => {
  await testEnvironment.cleanup();
});

describe("atomic financial operations", () => {
  it("retries a permission-denied commit only after a read wallet changes financially", async () => {
    const db = ownerDb();
    const walletRef = doc(db, "wallets", "retry-wallet");
    let walletData: Record<string, unknown> = {
      uid: "owner-a",
      amount: 10,
      totalIncome: 10,
      totalExpenses: 0,
      amountMinorUnits: 1000,
      totalIncomeMinorUnits: 1000,
      totalExpensesMinorUnits: 0,
      moneyVersion: 2,
      currencyCode: "USD",
      transactionCount: 0,
      lastFinancialMutationId: "previous",
    };
    let attempts = 0;
    let permissionReads = 0;
    const denied = Object.assign(new Error("stale commit"), {
      code: "permission-denied",
    });
    const snapshotFor = (
      ref: DocumentReference,
      data: Record<string, unknown>
    ) =>
      ({
        ref,
        exists: () => true,
        data: () => data,
      }) as unknown as DocumentSnapshot;
    const dependencies: FinancialTransactionDependencies = {
      runTransaction: async <T>(
        _database: ModularFirestore,
        updateFunction: (transaction: Transaction) => Promise<T>
      ): Promise<T> => {
        attempts += 1;
        let stagedUpdate: Record<string, unknown> | undefined;
        const transaction = {
          get: async (ref: DocumentReference) =>
            snapshotFor(ref, walletData),
          update: (_ref: DocumentReference, update: Record<string, unknown>) => {
            stagedUpdate = update;
            return transaction;
          },
        } as unknown as Transaction;
        const result = await updateFunction(transaction);
        if (attempts === 1) {
          walletData = {
            ...walletData,
            amount: 11,
            totalIncome: 11,
            amountMinorUnits: 1100,
            totalIncomeMinorUnits: 1100,
            lastFinancialMutationId: "concurrent-write",
          };
          throw denied;
        }
        walletData = { ...walletData, ...stagedUpdate };
        return result;
      },
      getDoc: async (ref) => {
        permissionReads += 1;
        return snapshotFor(ref, walletData);
      },
      wait: async () => {},
    };

    const result = await runFinancialTransaction(
      db,
      async (transaction, trackRead) => {
        const snapshot = await transaction.get(walletRef);
        trackRead(snapshot);
        const amount = snapshot.data()!.amount as number;
        transaction.update(walletRef, {
          amount: amount + 5,
          totalIncome: amount + 5,
          amountMinorUnits: (amount + 5) * 100,
          totalIncomeMinorUnits: (amount + 5) * 100,
          lastFinancialMutationId: "retried-write",
        });
        return amount + 5;
      },
      dependencies
    );

    expect(attempts).toBe(2);
    expect(permissionReads).toBe(1);
    expect(result).toBe(16);
    expect(walletData).toMatchObject({
      amount: 16,
      totalIncome: 16,
      amountMinorUnits: 1600,
      lastFinancialMutationId: "retried-write",
    });
  });

  it("does not retry a permission denial when financial snapshots are unchanged", async () => {
    const db = ownerDb();
    const walletRef = doc(db, "wallets", "unchanged-wallet");
    const walletData = {
      uid: "owner-a",
      amount: 10,
      totalIncome: 10,
      totalExpenses: 0,
      amountMinorUnits: 1000,
      totalIncomeMinorUnits: 1000,
      totalExpensesMinorUnits: 0,
      moneyVersion: 2,
      currencyCode: "USD",
      transactionCount: 0,
      lastFinancialMutationId: "same",
    };
    let attempts = 0;
    const denied = Object.assign(new Error("permission denied"), {
      code: "permission-denied",
    });
    const snapshotFor = (ref: DocumentReference) =>
      ({
        ref,
        exists: () => true,
        data: () => walletData,
      }) as unknown as DocumentSnapshot;
    const dependencies: FinancialTransactionDependencies = {
      runTransaction: async <T>(
        _database: ModularFirestore,
        updateFunction: (transaction: Transaction) => Promise<T>
      ): Promise<T> => {
        attempts += 1;
        const transaction = {
          get: async (ref: DocumentReference) => snapshotFor(ref),
          update: () => transaction,
        } as unknown as Transaction;
        await updateFunction(transaction);
        throw denied;
      },
      getDoc: async (ref) => snapshotFor(ref),
      wait: async () => {},
    };

    await expect(
      runFinancialTransaction(
        db,
        async (transaction, trackRead) => {
          const snapshot = await transaction.get(walletRef);
          trackRead(snapshot);
          return snapshot.data()!.amount;
        },
        dependencies
      )
    ).rejects.toBe(denied);
    expect(attempts).toBe(1);
  });

  it("recovers a missing authenticated profile once without overwriting existing fields", async () => {
    const db = ownerDb();
    const identity = {
      uid: "owner-a",
      email: "owner@example.test",
      name: "Initial Name",
      image: null,
    };
    const recovered = await ensureUserProfile(db, identity);
    expect(recovered).toMatchObject({
      uid: "owner-a",
      email: "owner@example.test",
      name: "Initial Name",
    });

    const before = (await getDoc(doc(db, "users", "owner-a"))).data();
    await ensureUserProfile(db, { ...identity, name: "New Auth Name" });
    await expect(getDoc(doc(db, "users", "owner-a")).then((snapshot) =>
      snapshot.data()
    )).resolves.toEqual(before);
  });

  it("restricts profile creation and updates to the matching document owner", async () => {
    const db = ownerDb();
    await assertFails(
      setDoc(doc(db, "users", "owner-b"), {
        uid: "owner-b",
        name: "Other owner",
      })
    );
    await assertFails(
      setDoc(doc(db, "users", "owner-a"), {
        uid: "owner-b",
        name: "Forged owner",
      })
    );
    await assertFails(deleteDoc(doc(db, "users", "owner-a")));
  });

  it("creates income and expense with matching wallet aggregates", async () => {
    await seedWallet("wallet-a", { amount: 100 });
    const db = ownerDb();
    const income = await create(db, input({ type: "income", amount: 20 }), "income-a");
    const expense = await create(
      db,
      input({ type: "expense", amount: 30, category: "groceries" }),
      "expense-a"
    );

    expect(income.success).toBe(true);
    expect(expense.success).toBe(true);
    await expect(readWallet()).resolves.toMatchObject({
      amount: 90,
      totalIncome: 20,
      totalExpenses: 30,
    });
  });

  it("edits an expense on the same wallet using its post-reversal balance", async () => {
    await seedWallet("wallet-a", { amount: 20, totalExpenses: 80 });
    await seedTransaction("expense-a", { amount: 80 });

    const result = await runFinancialOperation(
      ownerDb(),
      "owner-a",
      input({
        id: "expense-a",
        type: "expense",
        amount: 50,
        category: "groceries",
      })
    );

    expect(result.success).toBe(true);
    await expect(readWallet()).resolves.toMatchObject({
      amount: 50,
      totalExpenses: 50,
    });
    await expect(
      getDoc(doc(ownerDb(), "transactions", "expense-a")).then((snapshot) =>
        snapshot.data()
      )
    ).resolves.toMatchObject({ amount: 50, type: "expense" });
  });

  it("rejects an edit with a negative final balance and changes neither record", async () => {
    await seedWallet("wallet-a", { amount: 20, totalExpenses: 80 });
    await seedTransaction("expense-a", { amount: 80 });

    const result = await runFinancialOperation(
      ownerDb(),
      "owner-a",
      input({
        id: "expense-a",
        type: "expense",
        amount: 120,
        category: "groceries",
      })
    );

    expect(result).toMatchObject({
      success: false,
      msg: "Insufficient balance for this transaction.",
    });
    await expect(readWallet()).resolves.toMatchObject({
      amount: 20,
      totalExpenses: 80,
    });
    await expect(
      getDoc(doc(ownerDb(), "transactions", "expense-a")).then((snapshot) =>
        snapshot.data()
      )
    ).resolves.toMatchObject({ amount: 80 });
  });

  it("moves an edited transaction atomically between wallets", async () => {
    await seedWallet("wallet-a", { amount: 70, totalExpenses: 30 });
    await seedWallet("wallet-b", { amount: 40 });
    await seedTransaction("expense-a", { amount: 30 });

    const result = await runFinancialOperation(
      ownerDb(),
      "owner-a",
      input({
        id: "expense-a",
        walletId: "wallet-b",
        type: "expense",
        amount: 20,
        category: "groceries",
      })
    );

    expect(result.success).toBe(true);
    await expect(readWallet("wallet-a")).resolves.toMatchObject({
      amount: 100,
      totalExpenses: 0,
    });
    await expect(readWallet("wallet-b")).resolves.toMatchObject({
      amount: 20,
      totalExpenses: 20,
    });
  });

  it("deletes income and expense with their corresponding inverse effects", async () => {
    await seedWallet("wallet-a", {
      amount: 90,
      totalIncome: 100,
      totalExpenses: 10,
    });
    await seedTransaction("income-a", {
      type: "income",
      amount: 100,
      category: "",
    });
    await seedTransaction("expense-a", { amount: 10 });

    expect(
      (await runFinancialDeletion(ownerDb(), "owner-a", "expense-a", 0)).success
    ).toBe(true);
    expect(
      (await runFinancialDeletion(ownerDb(), "owner-a", "income-a", 0)).success
    ).toBe(true);
    await expect(readWallet()).resolves.toMatchObject({
      amount: 0,
      totalIncome: 0,
      totalExpenses: 0,
    });
  });

  it("rejects insufficient expenses and missing wallets without creating transactions", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    const db = ownerDb();
    const insufficient = await create(
      db,
      input({ type: "expense", amount: 6, category: "groceries" }),
      "expense-too-large"
    );
    const missingWallet = await create(
      db,
      input({ walletId: "missing-wallet" }),
      "missing-wallet-transaction"
    );

    expect(insufficient.msg).toContain("Insufficient balance");
    expect(missingWallet.msg).toContain("Wallet not found");
    await expect(readWallet()).resolves.toMatchObject({ amount: 5 });
    expect(
      (await getDoc(doc(db, "transactions", "expense-too-large"))).exists()
    ).toBe(false);
  });

  it("uses the same submission ID to prevent duplicate transaction writes", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    const db = ownerDb();
    const [first, duplicate] = await Promise.all([
      create(db, input({ type: "income", amount: 20 }), "same-submit"),
      create(db, input({ type: "income", amount: 20 }), "same-submit"),
    ]);
    const retried = await create(
      db,
      input({ type: "income", amount: 20 }),
      "same-submit"
    );

    expect(first.success).toBe(true);
    expect(duplicate.success).toBe(true);
    expect(retried.success).toBe(true);
    await expect(readWallet()).resolves.toMatchObject({
      amount: 25,
      totalIncome: 20,
    });
    await expect(
      getDocs(
        query(collection(db, "transactions"), where("uid", "==", "owner-a"))
      )
    ).resolves.toMatchObject({ size: 1 });
  });

  it("preserves concurrent wallet updates without lost writes", async () => {
    await seedWallet("wallet-a", { amount: 10 });
    const db = ownerDb();
    const results = await Promise.all([
      create(db, input({ type: "income", amount: 25 }), "concurrent-a"),
      create(db, input({ type: "income", amount: 35 }), "concurrent-b"),
    ]);

    expect(results.every((result) => result.success), JSON.stringify(results)).toBe(true);
    await expect(readWallet()).resolves.toMatchObject({
      amount: 70,
      totalIncome: 60,
    });
  });

  it("does not mutate financial data when a receipt upload fails", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    const failedUpload: UploadImage = async () => ({
      success: false,
      msg: "Receipt upload unavailable.",
    });
    const result = await create(
      ownerDb(),
      input({ image: { uri: "file:///receipt.jpg" } }),
      "upload-failure",
      failedUpload
    );

    expect(result).toMatchObject({
      success: false,
      msg: "Receipt upload unavailable.",
    });
    await expect(readWallet()).resolves.toMatchObject({ amount: 5 });
    expect(
      (await getDoc(doc(ownerDb(), "transactions", "upload-failure"))).exists()
    ).toBe(false);
  });

  it("reports an orphaned upload when Firestore rejects the transaction commit", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    const successfulUpload: UploadImage = async () => ({
      success: true,
      data: "https://example.com/receipt.jpg",
    });
    const result = await create(
      ownerDb(),
      input({ image: { uri: "file:///receipt.jpg" } }),
      "rejected-commit",
      successfulUpload
    );

    expect(result).toMatchObject({
      success: false,
      data: { orphanedUpload: true },
    });
    await expect(readWallet()).resolves.toMatchObject({ amount: 5 });
    expect(
      (await getDoc(doc(ownerDb(), "transactions", "rejected-commit"))).exists()
    ).toBe(false);
  });

  it("rejects cross-user reads and financial writes", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    const otherUserDb = testEnvironment
      .authenticatedContext("owner-b")
      .firestore() as unknown as ModularFirestore;

    await assertFails(getDoc(doc(otherUserDb, "wallets", "wallet-a")));
    await assertFails(
      updateDoc(doc(otherUserDb, "wallets", "wallet-a"), { amount: 900 })
    );
    const result = await runFinancialOperation(
      otherUserDb,
      "owner-b",
      input(),
      { submissionId: "unauthorized-transaction" }
    );
    expect(result.success).toBe(false);
    await expect(readWallet()).resolves.toMatchObject({ amount: 5 });
  });

  it("rejects transactions that would bypass aggregate integrity rules", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    const db = ownerDb();

    await assertFails(
      updateDoc(doc(db, "wallets", "wallet-a"), {
        amount: 500,
        totalIncome: 495,
      })
    );
    await assertFails(
      setDoc(doc(db, "transactions", "direct-write"), {
        uid: "owner-a",
        walletId: "wallet-a",
        type: "income",
        amount: 495,
        category: "",
        date: Timestamp.now(),
        description: "",
        image: null,
      })
    );
    await expect(readWallet()).resolves.toMatchObject({ amount: 5 });
  });

  it("rejects missing and non-owned transactions on edit/delete", async () => {
    await seedWallet("wallet-a");
    await seedTransaction("other-user-transaction", { uid: "owner-b" });
    const missing = await runFinancialDeletion(ownerDb(), "owner-a", "missing", 0);
    const otherUser = await runFinancialDeletion(
      ownerDb(),
      "owner-a", "other-user-transaction", 0);

    expect(missing.msg).toContain("Transaction not found");
    expect(otherUser.success).toBe(false);
  });

  it("does not delete wallets containing transactions or allow client deletes", async () => {
    await seedWallet("wallet-a");
    await seedTransaction("expense-a", { amount: 10 });
    const db = ownerDb();

    const result = await runWalletDeletion(db, "owner-a", "wallet-a");
    expect(result).toMatchObject({
      success: false,
      msg: "This wallet contains transactions and cannot be deleted.",
    });
    await assertFails(deleteDoc(doc(db, "wallets", "wallet-a")));
    await expect(readWallet()).resolves.toMatchObject({ uid: "owner-a" });
  });

  it("keeps deletion disabled when a legacy wallet has no verifiable history count", async () => {
    await seedWallet("wallet-a", { legacy: true });
    const result = await runWalletDeletion(ownerDb(), "owner-a", "wallet-a");

    expect(result).toMatchObject({
      success: false,
      msg: "Wallet history cannot be verified safely; deletion is disabled for this wallet.",
    });
    await expect(readWallet()).resolves.toMatchObject({ uid: "owner-a" });
  });

  it("serializes concurrent deletion and transaction creation without orphaning history", async () => {
    await seedWallet("wallet-a", { transactionCount: 0 });
    const db = ownerDb();
    const [deletion, creation] = await Promise.all([
      runWalletDeletion(db, "owner-a", "wallet-a"),
      create(db, input({ type: "income", amount: 10 }), "delete-create-race"),
    ]);
    const walletSnapshot = await getDoc(doc(db, "wallets", "wallet-a"));
    const transactionSnapshot = await getDoc(
      doc(db, "transactions", "delete-create-race")
    );

    expect(creation.success).toBe(true);
    expect(deletion.success).toBe(false);
    expect(transactionSnapshot.exists()).toBe(true);
    expect(walletSnapshot.data()).toMatchObject({ transactionCount: 1 });
  });

  it("uses the real wallet service for create, rename, income, reversal and blocked empty deletion", async () => {
    const db = ownerDb();
    vi.doMock("@/config/firebase", () => ({ auth: { currentUser: { uid: "owner-a" } }, firestore: db }));
    try {
      const { createOrUpdateWallet, deleteWallet } = await import("../services/wallet-service");
      const created = await createOrUpdateWallet({ name: "Demo", uid: "owner-a", currencyCode: "INR", image: null }, "A".repeat(20));
      expect(created.success, JSON.stringify(created)).toBe(true);
      const id = created.data.id;
      expect((await createOrUpdateWallet({ id, name: "Renamed", image: null })).success).toBe(true);
      expect((await create(db, input({ walletId: id, amount: 20000 }), "whole")).success).toBe(true);
      expect(await readWallet(id)).toMatchObject({ name: "Renamed", amountMinorUnits: 2000000, transactionCount: 1 });
      expect((await deleteWallet(id)).success).toBe(false);
      expect((await runFinancialDeletion(db, "owner-a", "whole", 0)).success).toBe(true);
      expect((await deleteWallet(id)).success).toBe(false);
      expect(await readWallet(id)).toMatchObject({ transactionCount: 0, amountMinorUnits: 0 });
    } finally {
      vi.doUnmock("@/config/firebase");
    }
  });

  it("blocks 20000 income on an owned unversioned Phone pay wallet without a currency", async () => {
    await seedWallet("phone-pay", { legacy: true, amount: 475, totalIncome: 500, totalExpenses: 25 });
    await testEnvironment.withSecurityRulesDisabled(async context => {
      await context.firestore().doc("wallets/phone-pay").update({ name: "Phone pay", image: null });
    });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000, uid: "owner-a" }), "integer-legacy");
    expect(result.success).toBe(false);
    expect(result.msg).toMatch(/unconfirmed/);
    expect(await readWallet("phone-pay")).not.toHaveProperty("currencyCode");
    expect((await getDoc(doc(ownerDb(), "transactions", "integer-legacy"))).exists()).toBe(false);
  });

  it("separates invalid legacy precision from authorization for a 20000 income", async () => {
    await seedWallet("phone-pay", { legacy: true, amount: 475.25, totalIncome: 500.25, totalExpenses: 25 });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000 }), "bad-legacy");
    expect(result).toMatchObject({ success: false, msg: "Legacy amount must be a safe whole major-unit value." });
    expect(await readWallet("phone-pay")).toMatchObject({ amount: 475.25 });
  });

  it("separates an unsupported currency from a rule denial on 20000 income", async () => {
    await seedWallet("phone-pay", { legacy: true, amount: 475, totalIncome: 500, totalExpenses: 25 });
    await testEnvironment.withSecurityRulesDisabled(async context => {
      await context.firestore().doc("wallets/phone-pay").update({ currencyCode: "JPY" });
    });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000 }), "wrong-unit");
    expect(result).toMatchObject({ success: false, msg: "Currency JPY is not enabled for financial records." });
    expect(await readWallet("phone-pay")).toMatchObject({ amount: 475 });
  });

  it("accepts an integer income when a v2 wallet has an existing incompatible expense projection", async () => {
    await seedWallet("phone-pay", { legacy: true, amount: 1, totalIncome: 1.29, totalExpenses: 0.29, transactionCount: 2 });
    await testEnvironment.withSecurityRulesDisabled(async context => {
      await context.firestore().doc("wallets/phone-pay").update({
        currencyCode: "INR", moneyVersion: 2, currencyOrigin: "reviewed-v1", amountMinorUnits: 100, totalIncomeMinorUnits: 129, totalExpensesMinorUnits: 29,
      });
    });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000 }), "prior-expense");
    expect(result.success, result.msg).toBe(true);
    expect(await readWallet("phone-pay")).toMatchObject({ amount: 20001, transactionCount: 3, totalExpensesMinorUnits: 29, totalIncomeMinorUnits: 2000129 });
    expect((await getDoc(doc(ownerDb(), "transactions", "prior-expense"))).data()?.amountMinorUnits).toBe(2000000);
  });

  it("denies a 20000 income on a foreign historical wallet", async () => {
    await seedWallet("phone-pay", { legacy: true, uid: "other", amount: 475, totalIncome: 500, totalExpenses: 25 });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000 }), "foreign-legacy");
    expect(result).toMatchObject({ success: false, msg: "You do not have permission to complete this financial change." });
    expect((await getDoc(doc(ownerDb(), "transactions", "foreign-legacy"))).exists()).toBe(false);
  });

  it.each([
    { opening: 21, amount: 0.29 },
    { opening: 25, amount: 0.04 },
    { opening: 0, amount: 0.04 },
    { opening: 0, amount: 1.25 },
  ])("checks rule projections from $opening minor units plus $amount", async ({ opening, amount }) => {
    await seedWallet("wallet-a", { transactionCount: 0 });
    await testEnvironment.withSecurityRulesDisabled(async context => {
      await context.firestore().doc("wallets/wallet-a").update({
        moneyVersion: 2, currencyCode: "INR", amount: opening / 100, totalIncome: opening / 100,
        amountMinorUnits: opening, totalIncomeMinorUnits: opening, totalExpensesMinorUnits: 0,
      });
    });
    const db = ownerDb();
    const result = await create(db, input({ amount, uid: "owner-a" }), "projection");
    const stored = await getDoc(doc(db, "transactions", "projection"));
    expect(result.success, JSON.stringify(result)).toBe(true);
    const minor = Math.round(amount * 100);
    expect(stored.data()).toMatchObject({ amountMinorUnits: minor, currencyCode: "INR" });
    expect(await readWallet()).toMatchObject({ amountMinorUnits: opening + minor, totalIncomeMinorUnits: opening + minor, transactionCount: 1 });
  });

  it("stores fractional amounts as versioned integer minor units", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    const result = await create(
      ownerDb(),
      input({ type: "expense", amount: 1.25, category: "groceries" }),
      "fractional"
    );

    expect(result.success, JSON.stringify(result)).toBe(true);
    await expect(readWallet()).resolves.toMatchObject({
      amount: 3.75,
      amountMinorUnits: 375,
      totalExpenses: 1.25,
      totalExpensesMinorUnits: 125,
      moneyVersion: 2,
      currencyCode: "USD",
    });
    await expect(
      getDoc(doc(ownerDb(), "transactions", "fractional")).then((snapshot) =>
        snapshot.data()
      )
    ).resolves.toMatchObject({
      amount: 1.25,
      amountMinorUnits: 125,
      moneyVersion: 2,
      currencyCode: "USD",
    });
  });

  it("rejects amounts with more than two decimal places without writes", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    const result = await create(
      ownerDb(),
      input({ amount: 1.001 }),
      "fractional-precision"
    );

    expect(result.success).toBe(false);
    await expect(readWallet()).resolves.toMatchObject({ amount: 5 });
  });

  it("does not permit client currency-only transaction edits", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    expect(
      (await create(ownerDb(), input(), "currency-update")).success
    ).toBe(true);

    await assertFails(
      updateDoc(doc(ownerDb(), "transactions", "currency-update"), {
        currencyCode: "INR",
      })
    );
    await expect(readWallet()).resolves.toMatchObject({
      amount: 25,
      currencyCode: "USD",
    });
  });

  it("rejects atomic paired wallet and transaction currency relabeling", async () => {
    await seedWallet("wallet-a", { amount: 5, transactionCount: 0 });
    const db = ownerDb();
    expect(
      (await create(db, input({ type: "income", amount: 20 }), "currency-pair"))
        .success
    ).toBe(true);

    const batch = writeBatch(db);
    batch.update(doc(db, "wallets", "wallet-a"), { currencyCode: "INR" });
    batch.update(doc(db, "transactions", "currency-pair"), {
      currencyCode: "INR", revision: 1,
    });
    await assertFails(batch.commit());
    await assertFails(
      setDoc(doc(db, "wallets", "unsupported-currency"), {
        uid: "owner-a",
        name: "Unsupported",
        image: null,
        amount: 0,
        totalIncome: 0,
        totalExpenses: 0,
        amountMinorUnits: 0,
        totalIncomeMinorUnits: 0,
        totalExpensesMinorUnits: 0,
        moneyVersion: 2,
        currencyCode: "XYZ",
        transactionCount: 0,
        created: new Date(),
      })
    );

    await expect(readWallet()).resolves.toMatchObject({
      amount: 25,
      currencyCode: "USD",
      transactionCount: 1,
    });
    await expect(
      getDoc(doc(db, "transactions", "currency-pair")).then((snapshot) =>
        snapshot.data()
      )
    ).resolves.toMatchObject({ amount: 20, currencyCode: "USD" });
  });

  it("rejects wallet creation with a forged mutation marker", async () => {
    const db = ownerDb();
    await assertFails(
      setDoc(doc(db, "wallets", "forged-marker"), {
        uid: "owner-a",
        name: "Forged",
        amount: 0,
        totalIncome: 0,
        totalExpenses: 0,
        amountMinorUnits: 0,
        totalIncomeMinorUnits: 0,
        totalExpensesMinorUnits: 0,
        moneyVersion: 2,
        currencyCode: "USD",
        lastFinancialMutationId: "replayed-transaction",
      })
    );
    expect(
      (await getDoc(doc(db, "wallets", "forged-marker"))).exists()
    ).toBe(false);
  });

  it("rejects replaying a deleted transaction using its stale wallet marker", async () => {
    await seedWallet("wallet-a");
    const db = ownerDb();
    expect(
      (await create(db, input({ type: "income", amount: 10 }), "replayed")).success
    ).toBe(true);
    expect((await runFinancialDeletion(db, "owner-a", "replayed", 0)).success).toBe(
      true
    );
    const walletBeforeReplay = await readWallet();
    const serviceReplay = await create(
      db,
      input({ type: "income", amount: 10 }),
      "replayed"
    );
    expect(serviceReplay.success).toBe(false);
    expect(serviceReplay.msg).toContain("completed and deleted");
    expect(
      (await getDoc(doc(db, "financialOperationTombstones", "replayed"))).data()
    ).toEqual({ uid: "owner-a", revision: 0 });
    await assertFails(
      getDoc(
        doc(
          testEnvironment
            .authenticatedContext("owner-b")
            .firestore() as unknown as ModularFirestore,
          "financialOperationTombstones",
          "replayed"
        )
      )
    );
    await assertFails(
      deleteDoc(doc(db, "financialOperationTombstones", "replayed"))
    );
    await assertFails(
      updateDoc(doc(db, "financialOperationTombstones", "replayed"), {
        uid: "owner-b",
      })
    );
    await assertFails(
      getDocs(collection(db, "financialOperationTombstones"))
    );
    await assertFails(
      setDoc(doc(db, "financialOperationTombstones", "forged"), {
        uid: "owner-a",
      })
    );
    await assertFails(
      setDoc(doc(db, "transactions", "replayed"), {
        uid: "owner-a",
        walletId: "wallet-a",
        type: "income",
        amount: 10,
        amountMinorUnits: 1000,
        moneyVersion: 2,
        currencyCode: "USD",
        category: "",
        date: Timestamp.now(),
        description: "",
        image: null,
      })
    );
    await expect(readWallet()).resolves.toEqual(walletBeforeReplay);
    expect((await getDoc(doc(db, "transactions", "replayed"))).exists()).toBe(
      false
    );
  });

  it("keeps concurrent same-ID replay and deletion financially consistent", async () => {
    await seedWallet("wallet-a", { amount: 5 });
    const db = ownerDb();
    expect(
      (await create(db, input({ type: "income", amount: 10 }), "delete-race"))
        .success
    ).toBe(true);

    const [deletion, replay] = await Promise.all([
      runFinancialDeletion(db, "owner-a", "delete-race", 0),
      create(db, input({ type: "income", amount: 10 }), "delete-race"),
    ]);

    expect(deletion.success).toBe(true);
    expect(
      replay.success ||
        replay.msg?.includes("completed and deleted")
    ).toBe(true);
    await expect(readWallet()).resolves.toMatchObject({
      amount: 5,
      totalIncome: 0,
    });
    expect((await getDoc(doc(db, "transactions", "delete-race"))).exists()).toBe(
      false
    );
    expect(
      (await getDoc(doc(db, "financialOperationTombstones", "delete-race"))).data()
    ).toEqual({ uid: "owner-a", revision: 0 });
  });

  it("rejects ownership changes and malformed direct transaction writes", async () => {
    await seedWallet("wallet-a");
    const db = ownerDb();
    expect((await create(db, input(), "immutable-owner")).success).toBe(true);

    await assertFails(
      updateDoc(doc(db, "transactions", "immutable-owner"), { uid: "owner-b" })
    );
    await assertFails(
      setDoc(doc(db, "transactions", "malformed"), {
        uid: "owner-a",
        walletId: "wallet-a",
        type: "income",
        amount: 3.141,
        amountMinorUnits: 314,
        moneyVersion: 2,
        currencyCode: "USD",
        category: "",
        date: "not-a-timestamp",
        description: "",
        image: null,
      })
    );
    await assertFails(
      deleteDoc(doc(db, "transactions", "immutable-owner"))
    );
    await expect(readWallet()).resolves.toMatchObject({ amount: 20 });
  });

  it("applies repeated cents, edits, moves and reversals without changing opening funds", async () => {
    const db = ownerDb();
    for (const id of ["wallet-a", "wallet-b"]) await seedWallet(id, { amount: 1, transactionCount: 0 });
    const cents = [1, 4, 29, 57, 125, 29, 29, 29];
    for (const [index, minor] of cents.entries()) {
      const result = await create(db, input({ amount: minor / 100 }), "cent-" + index);
      expect(result.success, result.msg).toBe(true);
    }
    const sum = cents.reduce((a, b) => a + b, 0);
    expect(await readWallet()).toMatchObject({ amountMinorUnits: 100 + sum, totalIncomeMinorUnits: sum, transactionCount: 8 });
    const edit = input({ id: "cent-2", type: "expense", category: "rent", amount: 0.57, walletId: "wallet-b" });
    expect((await runFinancialOperation(db, "owner-a", edit)).success).toBe(true);
    expect(await readWallet()).toMatchObject({ amountMinorUnits: 100 + sum - 29, transactionCount: 7 });
    expect(await readWallet("wallet-b")).toMatchObject({ amountMinorUnits: 43, totalExpensesMinorUnits: 57, transactionCount: 1 });
    expect((await runFinancialDeletion(db, "owner-a", "cent-2", 1)).success).toBe(true);
    expect(await readWallet("wallet-b")).toMatchObject({ amountMinorUnits: 100, totalExpensesMinorUnits: 0, transactionCount: 0 });
    await assertFails(deleteDoc(doc(db, "wallets", "wallet-b")));
    expect((await runWalletDeletion(db, "owner-a", "wallet-b")).success).toBe(false);
  });

  it("recovers an interrupted acknowledgement and rejects changed content under the same ID", async () => {
    await seedWallet("wallet-a", { transactionCount: 0 });
    const db = ownerDb();
    const data = input({ amount: 0.29 });
    await create(db, data, "retry");
    expect((await create(db, data, "retry")).success).toBe(true);
    expect((await create(db, input({ amount: 0.57 }), "retry")).success).toBe(false);
    expect(await readWallet()).toMatchObject({ amountMinorUnits: 29, transactionCount: 1 });
  });

  it("keeps competing fractional expenses above zero and permits recovery after rejection", async () => {
    await seedWallet("wallet-a", { amount: 1, transactionCount: 0 });
    const db = ownerDb();
    const expense = input({ type: "expense", category: "rent", amount: 0.57 });
    const pair = await Promise.all(["left", "right"].map(id => create(db, expense, id)));
    expect(pair.filter(r => r.success)).toHaveLength(1);
    expect(await readWallet()).toMatchObject({ amountMinorUnits: 43, transactionCount: 1 });
    expect((await create(db, input({ amount: 0.29 }), "recovery")).success).toBe(true);
    expect((await create(db, expense, pair[0].success ? "right" : "left")).success).toBe(true);
    expect(await readWallet()).toMatchObject({ amountMinorUnits: 15, totalExpensesMinorUnits: 114, transactionCount: 3 });
  });

  it("denies unsigned and cross-account reads, edits, deletions and reconciliation", async () => {
    await seedWallet("wallet-a", { transactionCount: 0 });
    await seedWallet("past", { legacy: true, transactionCount: 0 });
    expect((await create(ownerDb(), input(), "owned")).success).toBe(true);
    for (const context of [testEnvironment.unauthenticatedContext(), testEnvironment.authenticatedContext("other")]) {
      const db = context.firestore() as unknown as ModularFirestore;
      for (const path of ["wallets/wallet-a", "transactions/owned"]) {
        await assertFails(getDoc(doc(db, path)));
        await assertFails(updateDoc(doc(db, path), { uid: "other" }));
        await assertFails(deleteDoc(doc(db, path)));
      }
      await assertFails(updateDoc(doc(db, "wallets", "past"), { moneyVersion: 2, currencyCode: "USD" }));
    }
    const db = ownerDb();
    await assertFails(updateDoc(doc(db, "wallets", "past"), { currencyCode: "INR", moneyVersion: 2 }));
    await assertFails(deleteDoc(doc(db, "wallets", "past")));
    await assertFails(setDoc(doc(db, "currencyConfirmations", "past"), { uid: "owner-a" }));
    await assertFails(updateDoc(doc(db, "wallets", "wallet-a"), { uid: "other" }));
    expect(await readWallet()).toMatchObject({ uid: "owner-a", amountMinorUnits: 2000 });
  });

  it("rejects forged paired projections, minor units, currencies, versions and partial writes", async () => {
    await seedWallet("wallet-a", { transactionCount: 0 });
    const db = ownerDb();
    const row = { ...input({ amount: 0.29 }), uid: "owner-a", moneyVersion: 2, currencyCode: "USD",
      amountMinorUnits: 29, description: "", currencyOrigin: "created-v1", revision: 0 };
    const wallet = { amount: 0.29, amountMinorUnits: 29, totalIncome: 0.29, totalIncomeMinorUnits: 29,
      lastFinancialMutationId: "pair", transactionCount: 1 };
    const w = doc(db, "wallets", "wallet-a"), t = doc(db, "transactions", "pair");
    await assertFails(setDoc(t, row));
    await assertFails(updateDoc(w, wallet));
    for (const [txPatch, walletPatch] of [
      [{ currencyOrigin: "reviewed-v1" }, {}], [{ revision: 1 }, {}], [{ revision: -1 }, {}],
      [{ description: "x".repeat(501) }, {}], [{ description: {} }, {}], [{ arbitraryField: true }, {}],
      [{ amount: 0.29000000000000004 }, {}], [{ amountMinorUnits: 29.1 }, {}], [{ moneyVersion: 3 }, {}],
      [{ currencyCode: "INR" }, {}], [{ uid: "other" }, {}], [{ currencyCode: "JPY" }, { currencyCode: "JPY" }],
      [{}, { amount: 0.29000000000000004 }], [{}, { totalIncome: 0.28 }], [{}, { transactionCount: 2 }],
      [{}, { amount: 0.30, amountMinorUnits: 30 }], [{}, { moneyVersion: 3 }],
    ]) {
      const batch = writeBatch(db);
      batch.set(t, { ...row, ...txPatch });
      batch.update(w, { ...wallet, ...walletPatch });
      await assertFails(batch.commit());
    }
    expect((await getDoc(t)).exists()).toBe(false);
    expect(await readWallet()).toMatchObject({ amountMinorUnits: 0, transactionCount: 0 });
    const valid = writeBatch(db);
    valid.set(t, row);
    valid.update(w, wallet);
    await valid.commit();
    await assertFails(updateDoc(t, { amount: 0.57, amountMinorUnits: 57, revision: 1 }));
    expect((await getDoc(t)).data()?.amountMinorUnits).toBe(29);
  });

  it("handles large exact projections and rejects aggregate overflow atomically", async () => {
    await seedWallet("wallet-a", { transactionCount: 0 });
    const db = ownerDb();
    const big = await create(db, input({ amount: 70368744177663.99 }), "big");
    expect(big.success, big.msg).toBe(true);
    expect((await create(db, input({ amount: 0.01 }), "overflow")).success).toBe(false);
    expect(await readWallet()).toMatchObject({ amountMinorUnits: 7036874417766399, transactionCount: 1 });
    expect((await getDoc(doc(db, "transactions", "overflow"))).exists()).toBe(false);
  });

  it("blocks an unsupported or internally contradictory stored wallet without rewriting it", async () => {
    for (const patch of [{ moneyVersion: 3 }, { amount: 0.29, amountMinorUnits: 28 }]) {
      await seedWallet("wallet-a", { transactionCount: 0 });
      await testEnvironment.withSecurityRulesDisabled(async context => {
        await context.firestore().doc("wallets/wallet-a").update(patch);
      });
      const db = ownerDb();
      expect((await create(db, input(), "refused")).success).toBe(false);
      expect(await readWallet()).toMatchObject(patch);
      expect((await getDoc(doc(db, "transactions", "refused"))).exists()).toBe(false);
    }
  });

  it("rejects direct movement with a stale destination marker and no matching destination delta", async () => {
    await seedWallet("wallet-a", { transactionCount: 0 });
    await seedWallet("wallet-b", { transactionCount: 0 });
    const db = ownerDb();
    const id = "moving";
    expect((await create(db, input({ amount: 0.29 }), id)).success).toBe(true);
    expect((await runFinancialOperation(db, "owner-a", input({ id, walletId: "wallet-b", amount: 0.29 }))).success).toBe(true);
    const batch = writeBatch(db);
    batch.update(doc(db, "transactions", id), { walletId: "wallet-a", revision: 2 });
    batch.update(doc(db, "wallets", "wallet-b"), { amount: 0, amountMinorUnits: 0,
      totalIncome: 0, totalIncomeMinorUnits: 0, transactionCount: 0 });
    await assertFails(batch.commit());
    expect(await readWallet("wallet-a")).toMatchObject({ amountMinorUnits: 0, transactionCount: 0 });
    expect(await readWallet("wallet-b")).toMatchObject({ amountMinorUnits: 29, transactionCount: 1 });
    expect((await getDoc(doc(db, "transactions", id))).data()?.walletId).toBe("wallet-b");
  });

  it("keeps the reviewed revision across stale saves, deletion and direct revision changes", async () => {
    const db = ownerDb(), second = ownerDb();
    await seedWallet("wallet-a", { transactionCount: 0 });
    expect((await create(db, input({ amount: 10 }), "entry")).success).toBe(true);
    const row = doc(db, "transactions", "entry");
    const edit = input({ id: "entry", amount: 12, revision: 0 });
    expect((await runFinancialOperation(second, "owner-a", edit)).success).toBe(true);
    for (const request of [edit, { ...edit, description: "old note", amount: 10 }, { ...edit, revision: undefined }]) {
      expect((await runFinancialOperation(db, "owner-a", request)).msg).toMatch(/reopen/);
    }
    expect((await runFinancialDeletion(db, "owner-a", "entry", 0)).msg).toMatch(/reopen/);
    for (const revision of [0, 1, 2, 3, 1.5]) await assertFails(updateDoc(row, { revision }));
    for (const revision of [0, 1, 3, 1.5])
      await assertFails(updateDoc(row, { description: "forged transition", revision }));
    await assertFails(updateDoc(row, { description: "no revision" }));
    await assertFails(updateDoc(row, { revision: 2, currencyOrigin: "reviewed-v1" }));
    await assertFails(updateDoc(doc(testEnvironment.authenticatedContext("other").firestore() as unknown as ModularFirestore,
      "transactions", "entry"), { revision: 2, description: "other" }));
    const batch = writeBatch(db);
    batch.delete(row);
    batch.set(doc(db, "financialOperationTombstones", "entry"), { uid: "owner-a", revision: 0 });
    batch.update(doc(db, "wallets", "wallet-a"), { amount: 0, amountMinorUnits: 0,
      totalIncome: 0, totalIncomeMinorUnits: 0, transactionCount: 0 });
    await assertFails(batch.commit());
    expect((await getDoc(row)).data()).toMatchObject({ amount: 12, revision: 1 });
    expect(await readWallet()).toMatchObject({ amount: 12, transactionCount: 1 });
    expect((await runFinancialDeletion(db, "owner-a", "entry", 1)).success).toBe(true);
    expect((await getDoc(doc(db, "financialOperationTombstones", "entry"))).data()?.revision).toBe(1);
  });

  it("allows only one concurrent reassignment from a given revision", async () => {
    const db = ownerDb();
    for (const id of ["wallet-a", "b", "c"]) await seedWallet(id, { transactionCount: 0 });
    await create(db, input(), "move");
    const results = await Promise.all(["b", "c"].map(walletId =>
      runFinancialOperation(ownerDb(), "owner-a", input({ id: "move", walletId }))));
    expect(results.filter(r => r.success)).toHaveLength(1);
    expect(results.find(r => !r.success)?.msg).toMatch(/reopen/);
    const dest = (await getDoc(doc(db, "transactions", "move"))).data()!.walletId;
    for (const id of ["wallet-a", "b", "c"])
      expect(await readWallet(id)).toMatchObject({ amount: id === dest ? 20 : 0, transactionCount: id === dest ? 1 : 0 });
  });

  it("preserves an imported wallet and its history despite falsely empty counters", async () => {
    const db = ownerDb();
    await seedTransaction("orphan-risk", { amount: 1, type: "income", category: "" });
    await seedWallet("wallet-a", { transactionCount: 0 });
    expect((await runWalletDeletion(db, "owner-a", "wallet-a")).msg).toMatch(/disabled/);
    await assertFails(deleteDoc(doc(db, "wallets", "wallet-a")));
    expect(await readWallet()).toBeDefined();
    expect((await getDoc(doc(db, "transactions", "orphan-risk"))).exists()).toBe(true);
  });

  it("reverses a large expense exactly before applying the replacement effect", async () => {
    const n = 5000000000000000;
    const db = ownerDb();
    await seedWallet("wallet-a", { transactionCount: 0 });
    await testEnvironment.withSecurityRulesDisabled(async c => {
      await c.firestore().doc("wallets/wallet-a").update({ amountMinorUnits: n + 1, amount: (n + 1) / 100,
        openingBalanceMinorUnits: n + 1, totalIncomeMinorUnits: n, totalIncome: n / 100,
        totalExpensesMinorUnits: n, totalExpenses: n / 100 });
    });
    await seedTransaction("inc", { amount: n / 100, type: "income", category: "" });
    await seedTransaction("exp", { amount: n / 100, type: "expense", category: "rent" });
    const r = await runFinancialOperation(db, "owner-a", input({ id: "exp", type: "expense", category: "rent", amount: (n - 100) / 100 }));
    expect(r.success, r.msg).toBe(true);
    expect(await readWallet()).toMatchObject({ amountMinorUnits: n + 101, totalExpensesMinorUnits: n - 100 });
  });

  it("quarantines v2 records missing provenance and rejects client evidence fabrication", async () => {
    const db = ownerDb();
    await seedWallet("wallet-a", { amount: 475, totalIncome: 500, totalExpenses: 25, transactionCount: 2 });
    const wallet = doc(db, "wallets", "wallet-a");
    const data = { ...(await getDoc(wallet)).data() };
    delete data.currencyOrigin;
    await testEnvironment.withSecurityRulesDisabled(async c => { await c.firestore().doc(wallet.path).set(data); });
    expect((await create(db, input({ amount: 20000 }), "old")).success).toBe(false);
    for (const currencyOrigin of ["created-v1", "reviewed-v1"])
      await assertFails(updateDoc(wallet, { currencyOrigin }));
    expect(await readWallet()).toMatchObject({ amount: 475, currencyCode: "USD" });
    const paired = writeBatch(db);
    paired.update(wallet, { amount: 495, amountMinorUnits: 49500, totalIncome: 520,
      totalIncomeMinorUnits: 52000, lastFinancialMutationId: "unverified", transactionCount: 3 });
    paired.set(doc(db, "transactions", "unverified"), { ...input(), uid: "owner-a", description: "",
      moneyVersion: 2, amountMinorUnits: 2000, currencyCode: "USD", revision: 0, currencyOrigin: "created-v1" });
    await assertFails(paired.commit());
    expect((await getDoc(doc(db, "transactions", "unverified"))).exists()).toBe(false);
    await seedWallet("confirmed", { transactionCount: 0 });
    expect((await create(db, input({ walletId: "confirmed" }), "real")).success).toBe(true);
    const tx = doc(db, "transactions", "real");
    const old = { ...(await getDoc(tx)).data() };
    delete old.currencyOrigin;
    await testEnvironment.withSecurityRulesDisabled(async c => { await c.firestore().doc(tx.path).set(old); });
    expect((await runFinancialDeletion(db, "owner-a", "real", 0)).success).toBe(false);
    await assertFails(updateDoc(tx, { revision: 1, currencyOrigin: "created-v1" }));
  });

  it("replays a wallet intent concurrently, rejects payload changes and permits distinct same-name wallets", async () => {
    const db = ownerDb();
    vi.doMock("@/config/firebase", () => ({ auth: { currentUser: { uid: "owner-a" } }, firestore: db }));
    try {
      const { createOrUpdateWallet: save, createWalletRequestId } = await import("../services/wallet-service");
      const key = createWalletRequestId();
      const draft = { uid: "owner-a", currencyCode: "INR", name: "Daily", image: null };
      const pair = await Promise.all([save(draft, key), save(draft, key)]);
      expect(pair.every(r => r.success)).toBe(true);
      expect(pair[1].data.id).toBe(pair[0].data.id);
      expect((await save(draft, key)).data.id).toBe(pair[0].data.id);
      for (const patch of [{ amount: 30 }, { name: "Other" }, { currencyCode: "USD" }, { uid: "other" }, { image: 3 }])
        expect((await save({ ...draft, ...patch }, key)).success).toBe(false);
      expect((await save(draft, createWalletRequestId())).success).toBe(true);
      expect((await getDocs(query(collection(db, "wallets"), where("uid", "==", "owner-a")))).size).toBe(2);
    } finally { vi.doUnmock("@/config/firebase"); }
  });

  it("aligns description limits and permits financial recovery of invalid historical metadata", async () => {
    const db = ownerDb();
    await seedWallet("wallet-a", { transactionCount: 0 });
    const text = "\u00e9".repeat(500);
    expect((await runFinancialOperation(db, "owner-a", { ...input(), description: text + "x" },
      { submissionId: "long" })).success).toBe(false);
    expect((await create(db, input(), "repair")).success).toBe(true);
    const row = doc(db, "transactions", "repair");
    await assertFails(updateDoc(row, { revision: 1, description: text + "x" }));
    await assertFails(updateDoc(row, { revision: 1, description: 9 }));
    await updateDoc(row, { revision: 1, description: text });
    await testEnvironment.withSecurityRulesDisabled(async c => {
      await c.firestore().doc(row.path).update({ description: text + "x", image: 42 });
    });
    const fixed = await runFinancialOperation(db, "owner-a", {
      ...input({ id: "repair", revision: 1 }), description: "Reviewed" });
    expect(fixed.success, fixed.msg).toBe(true);
    expect((await getDoc(row)).data()).toMatchObject({ revision: 2, description: "Reviewed", image: null });
    await testEnvironment.withSecurityRulesDisabled(async c => {
      await c.firestore().doc(row.path).update({ description: { invalid: true } });
    });
    expect((await runFinancialDeletion(db, "owner-a", "repair", 2)).success).toBe(true);
    expect(await readWallet()).toMatchObject({ amount: 0, transactionCount: 0 });
  });

  it("rejects changed, removed and added attachments during replay without uploading", async () => {
    const db = ownerDb();
    await seedWallet("wallet-a", { transactionCount: 0 });
    const image = "https://res.cloudinary.com/test/image/upload/a";
    for (const attachment of [image, null]) {
      const id = attachment ? "attached" : "bare";
      const request = input({ image: attachment });
      expect((await create(db, request, id)).success).toBe(true);
      expect((await create(db, request, id)).success).toBe(true);
      for (const other of [image + "b", attachment ? null : image])
        expect((await create(db, input({ image: other }), id)).msg).toMatch(/already used/);
    }
    expect(await readWallet()).toMatchObject({ amount: 40, transactionCount: 2 });
  });

  it("permits zero creation but denies fabricated reviewed provenance, opening funds and identity rewrites", async () => {
    const db = ownerDb();
    const wallet = { uid: "owner-a", name: "New", creationName: "New", created: Timestamp.now(), image: null,
      creationImage: null, moneyVersion: 2, currencyOrigin: "created-v1", currencyCode: "USD",
      openingBalanceMinorUnits: 0, amount: 0, totalIncome: 0, totalExpenses: 0,
      amountMinorUnits: 0, totalIncomeMinorUnits: 0, totalExpensesMinorUnits: 0, transactionCount: 0 };
    const ref = doc(db, "wallets", "fresh");
    for (const patch of [{ currencyOrigin: "reviewed-v1" }, { openingBalanceMinorUnits: 1 }, { uid: "foreign" },
      { creationName: "Other" }, { currencyCode: "JPY" }, { lastFinancialMutationId: "unrelated" }])
      await assertFails(setDoc(ref, { ...wallet, ...patch }));
    await setDoc(ref, wallet);
    for (const patch of [{ currencyOrigin: "reviewed-v1" }, { openingBalanceMinorUnits: 1 }, { creationName: "Other" }])
      await assertFails(updateDoc(ref, patch));
    await assertFails(deleteDoc(ref));
    expect((await getDoc(ref)).data()).toMatchObject(wallet);
  });

  it("isolates identical wallet request tokens across authenticated owners", async () => {
    const request = "X".repeat(20);
    const ids = new Set();
    for (const uid of ["owner-a", "owner-b"]) {
      const db = testEnvironment.authenticatedContext(uid).firestore() as unknown as ModularFirestore;
      vi.resetModules();
      vi.doMock("@/config/firebase", () => ({ auth: { currentUser: { uid } }, firestore: db }));
      try {
        const { createOrUpdateWallet } = await import("../services/wallet-service");
        const r = await createOrUpdateWallet({ uid, name: "Daily", currencyCode: "USD", image: null }, request);
        expect(r.success, r.msg).toBe(true);
        expect(r.data.uid).toBe(uid);
        ids.add(r.data.id);
      } finally { vi.doUnmock("@/config/firebase"); }
    }
    expect(ids.size).toBe(2);
  });
});

describe("integrated ledger verification", () => {
  it("reconciles acknowledged wallet, activity, report and CSV values at each revision", async () => {
    const db = ownerDb();
    const uid = "owner-a";
    // Bind the dynamically imported wallet service to this test, even after the owner-switch cases.
    vi.resetModules();
    vi.doMock("@/config/firebase", () => ({auth:{currentUser:{uid}},firestore:db}));
    try {
      const {createOrUpdateWallet:save,createWalletRequestId} = await import("../services/wallet-service");
      const wallet = await save({uid,name:"Daily",currencyCode:"INR",image:null},createWalletRequestId());
      expect(wallet.success).toBe(true);
      const walletId = wallet.data.id;
      await seedWallet("other",{amount:11,transactionCount:0});
      await seedWallet("quarantine",{legacy:true,amount:500});
      const date=new Date("2026-01-15T00:00:00Z");
      const range=dateRange("2026-01-15","2026-01-15");
      async function verify(income:number,expense:number) {
        const list=async (name:string)=>(await getDocs(query(collection(db,name),where("uid","==",uid))))
          .docs.map(row=>({...row.data(),id:row.id}));
        const wallets=await list("wallets") as Wallet[];
        const items=await list("transactions") as Activity[];
        const current=wallets.find(w=>w.id===walletId)!;
        const balance=income-expense;
        const count=Number(income>0)+Number(expense>0);
        expect(current).toMatchObject({amount:balance/100,amountMinorUnits:balance,totalIncomeMinorUnits:income,
          totalExpensesMinorUnits:expense,transactionCount:count});
        expect(walletSummary(wallets)).toEqual({excluded:1,totals:[
          {currency:"INR",balance,income,expense},{currency:"USD",balance:1100,income:0,expense:0}]});
        expect(amountText({currency:"INR",minor:balance})).toBe("INR "+(balance/100).toFixed(2));
        const history=historyFor(items,current);
        expect(history).toHaveLength(count);
        const csv=transactionCsv(uid,history,range).trim().split("\r\n");
        expect(csv).toHaveLength(count+1);
        for(const row of activityRows(history)){
          const minor=row.type==="income" ? income : expense;
          expect(row).toMatchObject({currency:"INR",minor,iso:date.toISOString()});
          expect(csv.find(line=>line.startsWith('"'+row.id+'"'))).toContain('"INR","v2","2","'+minor+'","'+(minor/100).toFixed(2)+'"');
        }
        for(const period of ["weekly","monthly","yearly"] as const){
          const groups=partition(items,wallets,period,date).groups;
          if(count) expect(report(groups.get("INR")!,period,date)).toMatchObject({income,expense,net:balance});
          else expect(groups.size).toBe(0);
        }
      }
      await verify(0,0);
      const credit=input({walletId,date,amount:1.25});
      const debit=input({walletId,date,amount:0.29,type:"expense",category:"groceries"});
      const burst=await Promise.all([create(db,credit,"credit"),create(ownerDb(),credit,"credit")]);
      expect(burst.every(r=>r.success)).toBe(true);
      await verify(125,0);
      await create(db,debit,"debit"); // discard the acknowledgement and retry from a new client
      expect((await create(ownerDb(),debit,"debit")).success).toBe(true);
      await verify(125,29);
      expect((await create(db,{...debit,amount:0.97},"overdraft")).success).toBe(false);
      await verify(125,29);
      expect((await runFinancialOperation(db,uid,{...debit,id:"debit",amount:1.25,revision:0})).success).toBe(true);
      expect((await runFinancialDeletion(db,uid,"debit",0)).success).toBe(false);
      await verify(125,125);
      expect((await runFinancialDeletion(db,uid,"debit",1)).success).toBe(true);
      await verify(125,0);
      expect((await runFinancialDeletion(db,uid,"credit",0)).success).toBe(true);
      expect((await create(ownerDb(),credit,"credit")).success).toBe(false);
      await verify(0,0);
    } finally {vi.doUnmock("@/config/firebase");vi.resetModules();}
  },30000);

  it("serializes conflicting revisions and a racing delete without a partial reversal",async()=>{
    await seedWallet("wallet-a",{transactionCount:0});
    const db=ownerDb();
    expect((await create(db,input(),"race")).success).toBe(true);
    const results=await Promise.all([
      runFinancialOperation(db,"owner-a",input({id:"race",amount:0.29})),
      runFinancialOperation(ownerDb(),"owner-a",input({id:"race",amount:0.96})),
      runFinancialDeletion(ownerDb(),"owner-a","race",0),
    ]);
    expect(results.filter(r=>r.success)).toHaveLength(1);
    const row=(await getDoc(doc(db,"transactions","race"))).data();
    if(row) {
      expect(row.revision).toBe(1);
      expect([29,96]).toContain(row.amountMinorUnits);
      expect(await readWallet()).toMatchObject({amountMinorUnits:row.amountMinorUnits,transactionCount:1});
      expect((await runFinancialDeletion(db,"owner-a","race",1)).success).toBe(true);
    }
    expect(await readWallet()).toMatchObject({amountMinorUnits:0,totalIncomeMinorUnits:0,transactionCount:0});
  },20000);

  it("rejects a disconnected submission and reconnects with exactly one effect",async()=>{
    await seedWallet("wallet-a",{transactionCount:0});
    const db=ownerDb();
    const draft=input({amount:0.29});
    await disableNetwork(db);
    try {
      expect((await create(db,draft,"reconnect")).success).toBe(false);
      expect(await readWallet()).toMatchObject({amountMinorUnits:0,transactionCount:0});
    } finally {await enableNetwork(db);}
    expect((await create(db,draft,"reconnect")).success).toBe(true);
    expect((await create(ownerDb(),draft,"reconnect")).success).toBe(true);
    expect(await readWallet()).toMatchObject({amountMinorUnits:29,transactionCount:1});
  },20000);
});

it("never acknowledges an obsolete cached replay after the server has deleted the entry",async()=>{
  await seedWallet("wallet-a",{transactionCount:0});
  const db=ownerDb();
  const draft=input({amount:0.29});
  expect((await create(db,draft,"cached-replay")).success).toBe(true);
  await getDoc(doc(db,"transactions","cached-replay"));
  const sdk=await vi.importActual<typeof import("firebase/firestore")>("firebase/firestore");
  let interrupted=false;
  const intercept=(read:typeof getDoc)=>async(ref:DocumentReference)=>{
    const snapshot=await read(ref);
    if(!interrupted && ref.parent.id==="financialOperationTombstones"){
      await disableNetwork(db);
      const deleted=await runFinancialDeletion(ownerDb(),"owner-a","cached-replay",0);
      interrupted=deleted.success;
    }
    return snapshot;
  };
  vi.resetModules();
  vi.doMock("firebase/firestore",()=>({...sdk,getDoc:intercept(sdk.getDoc),getDocFromServer:intercept(sdk.getDocFromServer)}));
  try{
    const service=await import("../services/financial-operations");
    const result=await service.runFinancialOperation(db,"owner-a",draft,{submissionId:"cached-replay"});
    expect(interrupted).toBe(true);
    expect(result.success).toBe(false);
  } finally {
    vi.doUnmock("firebase/firestore");
    vi.resetModules();
    await enableNetwork(db);
  }
  expect((await create(db,draft,"cached-replay")).success).toBe(false);
  expect(await readWallet()).toMatchObject({amountMinorUnits:0,transactionCount:0});
});

it("does not queue a wallet rename against a disconnected cached document",async()=>{
  const db=ownerDb();
  const uid="owner-a";
  vi.resetModules();
  vi.doMock("@/config/firebase",()=>({auth:{currentUser:{uid}},firestore:db}));
  try{
    const {createOrUpdateWallet:save}=await import("../services/wallet-service");
    const wallet=await save({uid,name:"Before",image:null,currencyCode:"INR"},"R".repeat(20));
    expect(wallet.success).toBe(true);
    const id=wallet.data.id;
    const ref=doc(db,"wallets",id);
    await getDoc(ref);
    await disableNetwork(db);
    let stop:()=>void=()=>{};
    const queued=new Promise<string>(resolve=>{
      stop=onSnapshot(ref,{includeMetadataChanges:true},snap=>{
        if(snap.metadata.hasPendingWrites) resolve("queued");
      });
    });
    const edit=save({uid,id,name:"Offline",image:null});
    try{
      expect(await Promise.race([queued,edit.then(r=>r.success?"saved":"rejected")])).toBe("rejected");
    } finally {stop();await enableNetwork(db);await edit;}
    expect(await readWallet(id)).toMatchObject({name:"Before",amountMinorUnits:0});
    expect((await save({uid,id,name:"Online",image:null})).success).toBe(true);
    expect(await readWallet(id)).toMatchObject({name:"Online",amountMinorUnits:0});
  }finally{vi.doUnmock("@/config/firebase");vi.resetModules();}
});
