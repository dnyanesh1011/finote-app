import { GoogleAuthProvider, linkWithCredential, signInWithCredential, type Auth } from "firebase/auth";

// No production caller until native identity and server-side enrollment gates are available.
// Admission is an independent, trusted check. The provider must also enforce it at exchange.
export function googleBoundary(auth: Auth, requestToken: () => Promise<string | null>,
  admit: (token: string, linkingUid: string | null) => Promise<{ uid: string } | null>,
  generation: () => number) {
  let busy = false;
  return async (mode: "login" | "link") => {
    const owner = auth.currentUser;
    const start = generation();
    if (busy || Boolean(owner) !== (mode === "link")) return "blocked";
    busy = true;
    try {
      const token = await requestToken();
      if (!token) return "cancelled";
      if (owner !== auth.currentUser || start !== generation()) return "stale";
      const grant = await admit(token, owner?.uid ?? null);
      if (!grant?.uid || (owner && grant.uid !== owner.uid)) return "blocked";
      if (owner !== auth.currentUser || start !== generation()) return "stale";
      const credential = GoogleAuthProvider.credential(token);
      const result = owner ? await linkWithCredential(owner,credential) : await signInWithCredential(auth,credential);
      if (result.user !== auth.currentUser || result.user.uid !== grant.uid || (owner && owner !== result.user)) return "stale";
      return "accepted";
    } catch (error) {
      const code = (error as {code?:string})?.code;
      if (code === "SIGN_IN_CANCELLED") return "cancelled";
      if (code && ["auth/account-exists-with-different-credential","auth/credential-already-in-use",
        "auth/email-already-in-use","auth/provider-already-linked"].includes(code)) return "conflict";
      return "retry";
    } finally { busy = false; }
  };
}
