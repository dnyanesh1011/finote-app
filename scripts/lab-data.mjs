import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
const lab = createRequire(import.meta.url)("../dev/lab.json");

export function assertLocal(env = process.env) {
  if (env.GCLOUD_PROJECT !== "demo-finote-lab" || lab.project !== env.GCLOUD_PROJECT ||
      env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
      env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099") {
    throw new Error("Refusing to seed outside the dedicated local Auth and Firestore emulators.");
  }
}

export function fixtures(kind, uid, now = Date.now()) {
  if (!Object.hasOwn(lab.scenarios, kind)) throw new Error("Unknown scenario");
  const documents = [];
  const codes = kind === "empty" ? [] : kind === "mixed" ? ["INR", "USD", "EUR"] :
    kind === "historical" ? [null, "INR"] : ["INR"];
  codes.forEach((currency, index) => {
    const walletId = uid + "-" + index;
    const version = currency ? { currencyCode: currency, moneyVersion: 2, currencyOrigin: "created-v1" } : {};
    const count = kind === "large" ? 1000 : kind === "historical" ? (currency ? 0 : 2) : 18;
    let income = 0, expenses = 0;
    for (let i = 0; i < count; i++) {
      const plus = i % 3 === 0;
      const amount = plus ? 500 : 25;
      if (plus) income += amount;
      else expenses += amount;
      documents.push(["transactions/" + walletId + "-" + i, {
        uid, walletId, ...version, amount, ...(currency ? { amountMinorUnits: amount * 100, revision: 0 } : {}),
        date: new Date(now - (count - 1 - i) * 21600000), type: plus ? "income" : "expense",
        description: "Lab entry " + (i + 1), category: plus ? "" : i % 2 ? "groceries" : "rent", image: null,
      }]);
    }
    documents.push(["wallets/" + walletId, {
      uid, ...version, name: currency ? "Everyday " + currency : "Phone pay", image: null,
      created: new Date(now - index), amount: income - expenses, totalIncome: income, totalExpenses: expenses,
      ...(currency ? { openingBalanceMinorUnits: 0, amountMinorUnits: (income - expenses) * 100, totalIncomeMinorUnits: income * 100,
        totalExpensesMinorUnits: expenses * 100, transactionCount: count } : {}),
    }]);
  });
  return documents;
}

export function encode(value) {
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (value === null) return { nullValue: null };
  return typeof value === "number" ? { integerValue: String(value) } : { stringValue: value };
}

export async function post(url, body, fixture = false) {
  const result = await fetch(url, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(20000),
    headers: { "content-type": "application/json", ...(fixture ? { authorization: "Bearer owner" } : {}) },
    body: JSON.stringify(body),
  });
  if (!result.ok) throw new Error("Local fixture initialization failed (" + result.status + ")");
  return result.json();
}

// Capture server versions only for the historical fixture. Never accept paths or amounts from a device.
export async function seed(kind) {
  assertLocal();
  if (!Object.hasOwn(lab.scenarios, kind)) throw new Error("Unknown scenario");
  const email = kind + "-" + randomUUID().slice(0, 8) + "@example.invalid";
  const { localId } = await post("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key",
    { email, password: "FinoteDemo1!", returnSecureToken: true });
  if (!/^[a-zA-Z0-9_-]+$/.test(localId ?? "")) throw new Error("Invalid local Auth response");
  const root = "projects/" + lab.project + "/databases/(default)/documents";
  const rows = fixtures(kind, localId);
  const versions = {};
  for (let i = 0; i < rows.length; i += 400) {
    const writes = rows.slice(i, i + 400).map(([path, fields]) => ({
      currentDocument: { exists: false },
      update: { name: root + "/" + path, fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, encode(v)])) },
    }));
    const result = await post("http://127.0.0.1:8080/v1/" + root + ":commit", { writes }, true);
    if (kind === "historical") writes.forEach((w, j) => {
      versions[w.update.name] = result.writeResults[j].updateTime;
    });
  }
  return { email, uid: localId, versions, opening: kind === "historical" ? 0 : null };
}
