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
