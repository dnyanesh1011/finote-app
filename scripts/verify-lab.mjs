import { randomBytes } from "node:crypto";
import { finishRecovery, policyError } from "../utils/password-policy.ts";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase/app";
import { initializeAuth, connectAuthEmulator, signInWithEmailAndPassword, updatePassword, reauthenticateWithCredential,
  EmailAuthProvider, sendPasswordResetEmail, verifyPasswordResetCode, confirmPasswordReset, inMemoryPersistence, signOut } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, collection, query, where, getDocsFromServer, doc, getDocFromServer,
  setDoc, updateDoc, terminate } from "firebase/firestore";
function fresh(email) {
  let value;
  do { value = "Aa7" + randomBytes(20).toString("hex"); } while (policyError(value,email));
  return value;
}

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
        assert.equal(auth.emulatorConfig?.host, host);
        assert.equal(lab.project, "demo-finote-lab");
        assert.ok(user.providerData.some(provider => provider.providerId === "password"));
        await assert.rejects(reauthenticateWithCredential(user, EmailAuthProvider.credential(email, "incorrect-synthetic-input")),
          error => ["auth/invalid-credential", "auth/wrong-password"].includes(error.code));
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(email, "FinoteDemo1!"));
        const prior = fresh(email);
        await updatePassword(user, prior);
        await signOut(auth);
        await signInWithEmailAndPassword(auth, email, prior);
        await signOut(auth);
        await sendPasswordResetEmail(auth, email);
        const actions = await (await fetch("http://" + host + ":" + lab.auth +
          "/emulator/v1/projects/" + lab.project + "/oobCodes", {redirect:"error"})).json();
        const code = actions.oobCodes.findLast(item => item.email === email && item.requestType === "PASSWORD_RESET")?.oobCode;
        assert.ok(code && (await verifyPasswordResetCode(auth,code)) === email);
        const reset = fresh(email);
        const confirm = (action, value) => confirmPasswordReset(auth,action,value);
        const rejected = "Request a new reset link.";
        assert.equal(await finishRecovery(randomBytes(16).toString("hex"),reset,email,confirm), rejected);
        assert.ok(await finishRecovery(code,"invalid",email,confirm));
        assert.equal(await finishRecovery(code,reset,email,confirm),"");
        assert.equal(await finishRecovery(code,reset,email,confirm),rejected);
        await assert.rejects(signInWithEmailAndPassword(auth,email,prior),
          error => ["auth/invalid-credential","auth/wrong-password"].includes(error.code));
        assert.ok((await signInWithEmailAndPassword(auth,email,reset)).user.uid === uid);
        await signOut(auth);
        console.log("Verified change, recovery request, action, invalid input, completion, replay denial and both logins.");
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
