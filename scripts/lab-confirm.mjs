import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { assertLocal, encode, post } from "./lab-data.mjs";

const codes = createRequire(import.meta.url)("../utils/currency-codes.json");
const root = "projects/demo-finote-lab/databases/(default)/documents";
const fields = data => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, encode(v)]));

// This adapter accepts only the two-row, zero-opening lab seed. The seed commit
// versions pin owner, original amounts, record identities and every other field.
export function reviewHistory(account, docs) {
  const { uid, versions, opening } = account;
  const walletId = uid + "-0";
  const ids = ["wallets/" + walletId, "transactions/" + walletId + "-0", "transactions/" + walletId + "-1"];
  if (opening !== 0 || docs.length !== ids.length) throw new Error("Unverified opening or incomplete history");
  const ordered = ids.map(id => {
    const name = root + "/" + id;
    const record = docs.find(d => d.name === name);
    if (!versions[name] || record?.updateTime !== versions[name] || record.fields.uid?.stringValue !== uid ||
        ["currencyCode", "currencyOrigin", "revision", "moneyVersion", "amountMinorUnits", "transactionCount", "totalIncomeMinorUnits",
          "totalExpensesMinorUnits"].some(k => Object.hasOwn(record.fields, k))) throw new Error("History changed");
    return record;
  });
  const integer = value => {
    if (!/^(0|[1-9][0-9]*)$/.test(value?.integerValue)) throw new Error("Missing integer evidence");
    const n = Number(value.integerValue);
    if (!Number.isSafeInteger(n * 100) || n < 0) throw new Error("Invalid amount");
    return n;
  };
  const [wallet, ...history] = ordered;
  const rows = history.map(({ name, fields: f }) => {
    const amount = integer(f.amount);
    const type = f.type?.stringValue;
    const date = f.date?.timestampValue;
    if (!amount || !["income", "expense"].includes(type) || f.walletId?.stringValue !== walletId ||
        !Number.isFinite(Date.parse(date))) throw new Error("Invalid transaction");
    return { id: name.split("/").pop(), amount, type, date };
  });
  const total = type => rows.reduce((sum, row) => sum + (row.type === type ? row.amount : 0), 0);
  const income = total("income"), expense = total("expense"), balance = opening + income - expense;
  if (integer(wallet.fields.totalIncome) !== income || integer(wallet.fields.totalExpenses) !== expense ||
      integer(wallet.fields.amount) !== balance) throw new Error("Ledger mismatch");
  return { walletId, name: wallet.fields.name.stringValue, opening, income, expense, balance, rows };
}

export async function confirmHistory(account, action, headers, send) {
  assertLocal();
  const idToken = headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  if (!idToken) return send(403);
  const auth = "http://" + process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const { users } = await post(auth + "/identitytoolkit.googleapis.com/v1/accounts:lookup?key=demo-key", { idToken });
  const { uid, email, versions } = account;
  if (users?.[0]?.localId !== uid || users[0].email !== email) return send(403);
  const db = "http://" + process.env.FIRESTORE_EMULATOR_HOST + "/v1/" + root;
  const walletId = uid + "-0";
  const wallet = root + "/wallets/" + walletId;
  const audit = root + "/currencyConfirmations/" + walletId;
  const snapshots = await post(db + ":batchGet", { documents: [wallet, audit] }, true);
  const existing = snapshots.find(s => s.found?.name === audit)?.found?.fields;
  const selection = headers["x-finote-currencies"]?.split(",") ?? [];
  const code = selection[0];
  if (action === "confirm" && (codes[code] !== 2 || selection.length !== 3 ||
      !selection.every(c => c === code) || !account.review || account.review !== headers["x-finote-review"]))
    return send(409);
  if (existing) {
    const confirmed = existing.currencyCode.stringValue;
    if (action === "confirm" && confirmed !== code) return send(409);
    return send(200, { confirmed });
  }
  const history = await post(db + ":runQuery", { structuredQuery: { from: [{ collectionId: "transactions" }],
    where: { fieldFilter: { field: { fieldPath: "walletId" }, op: "EQUAL", value: { stringValue: walletId } } },
    limit: 3 } }, true);
  const docs = [snapshots.find(s => s.found?.name === wallet)?.found, ...history.map(r => r.document)].filter(Boolean);
  let plan;
  try {
    plan = reviewHistory(account, docs);
  } catch {
    return send(409);
  }
  if (action === "review") {
    account.review = randomUUID();
    return send(200, { plan, review: account.review });
  }
  const update = (name, amounts) => {
    const data = fields({ moneyVersion: 2, currencyOrigin: "reviewed-v1", currencyCode: code, ...amounts });
    return { update: { name, fields: data }, updateMask: { fieldPaths: Object.keys(data) },
      currentDocument: { updateTime: versions[name] } };
  };
  await post(db + ":commit", { writes: [
    update(wallet, { openingBalanceMinorUnits: plan.opening * 100, amountMinorUnits: plan.balance * 100, totalIncomeMinorUnits: plan.income * 100,
      totalExpensesMinorUnits: plan.expense * 100, transactionCount: plan.rows.length }),
    ...plan.rows.map(row => update(root + "/transactions/" + row.id, { revision: 0, amountMinorUnits: row.amount * 100 })),
    { currentDocument: { exists: false }, update: { name: audit, fields: fields({
      uid, walletId, currencyCode: code, source: "unversioned-whole-major", targetVersion: 2,
      reviewed: JSON.stringify(plan), selections: selection.join(","), versions: JSON.stringify(versions),
    }) }, updateTransforms: [{ fieldPath: "confirmedAt", setToServerValue: "REQUEST_TIME" }] },
  ] }, true);
  return send(200, { confirmed: code });
}
