import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase/app";
import { initializeAuth, connectAuthEmulator, signInWithEmailAndPassword, updatePassword, reauthenticateWithCredential,
  EmailAuthProvider, inMemoryPersistence, signOut } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, collection, query, where, getDocsFromServer, doc, getDocFromServer,
  setDoc, updateDoc, terminate } from "firebase/firestore";

export async function verify(lab, session) {
  const host = "127.0.0.1";
  const request = (path, id = session) => fetch("http://" + host + ":" + lab.control + "/" + path,
    { method: "POST", headers: { "x-finote-session": id }, redirect: "error" });
  assert.equal((await request("reset/standard", "wrong")).status, 403);
  assert.equal((await request("reset/unknown")).status, 403);
  const app = initializeApp({ apiKey: "demo-key", projectId: lab.project }, "local-check");
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  connectAuthEmulator(auth, "http://" + host + ":" + lab.auth);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, host, lab.store);
  try {
    let first;
    for (const [kind, count] of Object.entries({ standard: 18, empty: 0, historical: 2, mixed: 54, large: 1000, loading: 18, error: 18 })) {
      const { email } = await (await request("open/" + kind)).json();
      assert.ok(email?.endsWith("@example.invalid"));
      const { user } = await signInWithEmailAndPassword(auth, email, "FinoteDemo1!");
      const uid = user.uid;
      const rows = await getDocsFromServer(query(collection(db, "transactions"), where("uid", "==", uid)));
      assert.equal(rows.size, count);
      if (first) await assert.rejects(getDocFromServer(first), { code: "permission-denied" });
      else {
        first = doc(db, "wallets", uid + "-0");
        const latest = doc(db, "transactions", uid + "-0-17");
        await updateDoc(latest, { revision: 1, description: "Lab entry 18 / updated 1" });
        await assert.rejects(updateDoc(latest, { revision: 1, description: "stale" }), { code: "permission-denied" });
        assert.equal((await getDocFromServer(latest)).data().revision, 1);
        const profile = doc(db, "users", uid);
        await setDoc(profile, { uid, email, name: "Sample", image: null, createdAt: new Date() });
        await updateDoc(profile, { name: "Local edit" });
        assert.equal((await getDocFromServer(profile)).data().name, "Local edit");
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(email, "FinoteDemo1!"));
        await updatePassword(user, "OnlyForLab2!");
        await signOut(auth);
        await signInWithEmailAndPassword(auth, email, "OnlyForLab2!");
        assert.notEqual((await (await request("reset/standard")).json()).email, email);
      }
      const history = (action, token, review = "", choices = "") =>
        fetch("http://" + host + ":" + lab.control + "/" + action + "/historical", {
          method: "POST", redirect: "error", headers: { "x-finote-session": session, authorization: "Bearer " + token,
            "x-finote-review": review, "x-finote-currencies": choices } });
      if (kind === "historical") {
        const token = await user.getIdToken();
        const { plan, review } = await (await history("review", token)).json();
        assert.equal(plan?.balance, 475);
        const wallet = doc(db, "wallets", plan.walletId);
        await assert.rejects(updateDoc(wallet, { currencyCode: "USD" }), { code: "permission-denied" });
        const confirm = choices => history("confirm", token, review, choices);
        for (const choices of ["INR", "JPY,JPY,JPY", "USD,USD,EUR"])
          assert.equal((await confirm(choices)).status, 409);
        assert.equal((await getDocFromServer(wallet)).data().currencyCode, undefined);
        for (let i = 0; i < 2; i++)
          assert.equal((await (await confirm("INR,INR,INR")).json()).confirmed, "INR");
        assert.equal((await confirm("USD,USD,USD")).status, 409);
        const updated = (await getDocFromServer(wallet)).data();
        assert.equal(updated.amountMinorUnits, 47500);
        assert.equal(updated.transactionCount, 2);
        assert.equal(updated.currencyOrigin, "reviewed-v1");
        assert.equal(updated.openingBalanceMinorUnits, 0);
        await assert.rejects(updateDoc(wallet, { currencyOrigin: "created-v1" }), { code: "permission-denied" });
        for (const row of rows.docs) {
          const after = (await getDocFromServer(row.ref)).data();
          assert.equal(after.currencyCode, "INR");
          assert.equal(after.revision, 0);
          assert.equal(after.currencyOrigin, "reviewed-v1");
          assert.equal(after.amountMinorUnits, row.data().amount * 100);
          assert.equal(after.description, row.data().description);
        }
        await assert.rejects(updateDoc(doc(db, "currencyConfirmations", plan.walletId), { uid }), { code: "permission-denied" });
        const fresh = await (await request("reset/historical")).json();
        const next = (await signInWithEmailAndPassword(auth, fresh.email, "FinoteDemo1!")).user;
        const freshToken = await next.getIdToken();
        assert.equal((await confirm("INR,INR,INR")).status, 403);
        const pending = await (await history("review", freshToken)).json();
        const changed = doc(db, "wallets", pending.plan.walletId);
        await updateDoc(changed, { name: "Changed after review" });
        assert.equal((await history("confirm", freshToken, pending.review, "INR,INR,INR")).status, 409);
        assert.equal((await getDocFromServer(changed)).data().currencyCode, undefined);
        for (const row of pending.plan.rows)
          assert.equal((await getDocFromServer(doc(db, "transactions", row.id))).data().currencyCode, undefined);
        console.log("Verified explicit review, atomic confirmation, replay, account reset and stale review rejection");
      }
      if (kind === "mixed") assert.equal((await history("review", await user.getIdToken())).status, 403);
      console.log("Verified", kind, count, "transactions");
    }
    await signOut(auth);
    await assert.rejects(getDocFromServer(first), { code: "permission-denied" });
    console.log("PASS: both relays, scenario initialization, reset, profile, password, owner and sign-out rules.");
  } finally {
    await terminate(db);
    await deleteApp(app);
  }
}
