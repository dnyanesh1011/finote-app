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
  doc,
  getDoc,
  getDocs,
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
  }> = {}
) => {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const wallet = {
      uid: values.uid ?? "owner-a",
      name: id,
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
    uid: string;
  }> = {}
) => ({
  type: values.type ?? "income",
  amount: values.amount ?? 20,
  category: values.category ?? "",
  walletId: values.walletId ?? "wallet-a",
  date: values.date ?? new Date("2026-01-15T12:00:00.000Z"),
  image: values.image ?? null,
  ...(values.id ? { id: values.id } : {}),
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
      (await runFinancialDeletion(ownerDb(), "owner-a", "expense-a")).success
    ).toBe(true);
    expect(
      (await runFinancialDeletion(ownerDb(), "owner-a", "income-a")).success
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
    const missing = await runFinancialDeletion(ownerDb(), "owner-a", "missing");
    const otherUser = await runFinancialDeletion(
      ownerDb(),
      "owner-a",
      "other-user-transaction"
    );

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
    await seedWallet("wallet-a");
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

    expect(deletion.success && creation.success).toBe(false);
    if (transactionSnapshot.exists()) {
      expect(creation.success).toBe(true);
      expect(deletion.success).toBe(false);
      expect(walletSnapshot.data()).toMatchObject({ transactionCount: 1 });
    } else {
      expect(deletion.success).toBe(true);
      expect(creation.success).toBe(false);
      expect(walletSnapshot.exists()).toBe(false);
    }
  });

  it("uses the real wallet service for create, rename, income, reversal and empty deletion", async () => {
    const db = ownerDb();
    vi.doMock("@/config/firebase", () => ({ auth: { currentUser: { uid: "owner-a" } }, firestore: db }));
    try {
      const { createOrUpdateWallet, deleteWallet } = await import("../services/wallet-service");
      const created = await createOrUpdateWallet({ name: "Demo", uid: "owner-a", currencyCode: "INR", image: null });
      expect(created.success, JSON.stringify(created)).toBe(true);
      const id = created.data.id;
      expect((await createOrUpdateWallet({ id, name: "Renamed", image: null })).success).toBe(true);
      expect((await create(db, input({ walletId: id, amount: 20000 }), "whole")).success).toBe(true);
      expect(await readWallet(id)).toMatchObject({ name: "Renamed", amountMinorUnits: 2000000, transactionCount: 1 });
      expect((await deleteWallet(id)).success).toBe(false);
      expect((await runFinancialDeletion(db, "owner-a", "whole")).success).toBe(true);
      expect((await deleteWallet(id)).success).toBe(true);
    } finally {
      vi.doUnmock("@/config/firebase");
    }
  });

  it("replays 20000 income on an owned unversioned Phone pay wallet without a currency", async () => {
    await seedWallet("phone-pay", { amount: 475, totalIncome: 500, totalExpenses: 25 });
    await testEnvironment.withSecurityRulesDisabled(async context => {
      await context.firestore().doc("wallets/phone-pay").update({ name: "Phone pay", image: null });
    });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000, uid: "owner-a" }), "integer-legacy");
    expect(result.success, JSON.stringify(result)).toBe(true);
    // Characterize the existing compatibility path. USD does not establish historical intent.
    expect(await readWallet("phone-pay")).toMatchObject({ amountMinorUnits: 2047500, currencyCode: "USD" });
  });

  it("separates invalid legacy precision from authorization for a 20000 income", async () => {
    await seedWallet("phone-pay", { amount: 475.25, totalIncome: 500.25, totalExpenses: 25 });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000 }), "bad-legacy");
    expect(result).toMatchObject({ success: false, msg: "Legacy amount must be a safe whole major-unit value." });
    expect(await readWallet("phone-pay")).toMatchObject({ amount: 475.25 });
  });

  it("separates an unsupported currency from a rule denial on 20000 income", async () => {
    await seedWallet("phone-pay", { amount: 475, totalIncome: 500, totalExpenses: 25 });
    await testEnvironment.withSecurityRulesDisabled(async context => {
      await context.firestore().doc("wallets/phone-pay").update({ currencyCode: "JPY" });
    });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000 }), "wrong-unit");
    expect(result).toMatchObject({ success: false, msg: "Currency JPY is not enabled for financial records." });
    expect(await readWallet("phone-pay")).toMatchObject({ amount: 475 });
  });

  it("denies an integer income when a v2 wallet has an existing incompatible expense projection", async () => {
    await seedWallet("phone-pay", { amount: 1, totalIncome: 1.29, totalExpenses: 0.29, transactionCount: 2 });
    await testEnvironment.withSecurityRulesDisabled(async context => {
      await context.firestore().doc("wallets/phone-pay").update({
        currencyCode: "INR", moneyVersion: 2, amountMinorUnits: 100, totalIncomeMinorUnits: 129, totalExpensesMinorUnits: 29,
      });
    });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000 }), "prior-expense");
    expect(result).toMatchObject({ success: false, msg: "You do not have permission to complete this financial change." });
    expect(await readWallet("phone-pay")).toMatchObject({ amount: 1, transactionCount: 2 });
    expect((await getDoc(doc(ownerDb(), "transactions", "prior-expense"))).exists()).toBe(false);
  });

  it("denies a 20000 income on a foreign historical wallet", async () => {
    await seedWallet("phone-pay", { uid: "other", amount: 475, totalIncome: 500, totalExpenses: 25 });
    const result = await create(ownerDb(), input({ walletId: "phone-pay", amount: 20000 }), "foreign-legacy");
    expect(result).toMatchObject({ success: false, msg: "You do not have permission to complete this financial change." });
    expect((await getDoc(doc(ownerDb(), "transactions", "foreign-legacy"))).exists()).toBe(false);
  });

  it.each([
    { opening: 21, amount: 0.29, denied: true }, // Only the transaction projection fails.
    { opening: 25, amount: 0.04, denied: true }, // Only wallet projections fail.
    { opening: 0, amount: 0.04, denied: false },
    { opening: 0, amount: 1.25, denied: false },
  ])("checks rule projections from $opening minor units plus $amount", async ({ opening, amount, denied }) => {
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
    if (denied) {
      // Characterize the current rule denial until projection compatibility is reviewed.
      expect(result).toMatchObject({ success: false, msg: "You do not have permission to complete this financial change." });
      expect(stored.exists()).toBe(false);
      expect(await readWallet()).toMatchObject({ amountMinorUnits: opening, totalIncomeMinorUnits: opening, transactionCount: 0 });
    } else {
      expect(result.success, JSON.stringify(result)).toBe(true);
      expect(stored.data()).toMatchObject({ amountMinorUnits: amount * 100, currencyCode: "INR" });
    }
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
      currencyCode: "INR",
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
    expect((await runFinancialDeletion(db, "owner-a", "replayed")).success).toBe(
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
    ).toEqual({ uid: "owner-a" });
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
      runFinancialDeletion(db, "owner-a", "delete-race"),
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
    ).toEqual({ uid: "owner-a" });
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
});
