import { policyError } from "@/utils/password-policy";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AuthContextType, UserType } from "@/types";
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updatePassword as firebaseUpdatePassword,
} from "firebase/auth";
import { auth, firestore } from "@/config/firebase";
import { useRouter } from "expo-router";
import { ensureUserProfile } from "@/services/user-profile";

import { updateUser } from "@/services/user-service";
import { busyMessage, nameError, passwordAvailable, recoveryEmail, resetAccepted, safeFailure, sessionChanged } from "@/utils/account-security";

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserType>(null);
  const [initializing, setInitializing] = useState(true);
  const authGeneration = useRef(0);
  const router = useRouter();

  const uid = user?.uid;
  useEffect(() => {
    if (!initializing) router.replace(uid ? "/(tabs)" : "/(auth)/welcome");
  }, [initializing, uid, router]);

  const session = useRef(auth.currentUser);
  const pending = useRef<symbol | null>(null);
  // A registration can notify the observer before the credential promise resolves.
  // Only apply the requested name to the exact Firebase user returned by creation.
  const registration = useRef<Promise<{ account: typeof auth.currentUser; name: string } | null> | null>(null);
  const profileRevision = useRef(0);
  const loadProfile = useCallback(async (account: NonNullable<typeof auth.currentUser>) => {
    const version = authGeneration.current;
    const revision = ++profileRevision.current;
    const active = () => auth.currentUser === account && authGeneration.current === version &&
      profileRevision.current === revision;
    const identity = { uid: account.uid, email: account.email, name: account.displayName,
      emailVerified: account.emailVerified, passwordLinked: passwordAvailable(account) };
    setUser({ ...identity, profileLoading: true });
    const creating = registration.current;
    registration.current = null;
    const created = creating && await creating;
    if (!active()) return;
    try {
      const profile = await ensureUserProfile(firestore, { uid: account.uid, email: account.email,
        name: account.displayName, image: null }, created?.account === account ? created.name : undefined, active);
      const saved = typeof profile.name === "string" && !nameError(profile.name) ? profile.name.trim() : identity.name;
      if (active()) setUser({ ...identity, name: saved });
    } catch {
      if (active()) setUser({ ...identity, profileUnavailable: true });
    }
  }, []);
  useEffect(() => {
    const invalidate = () => ++authGeneration.current;
    const unsubscribe = onAuthStateChanged(auth, account => {
      invalidate();
      session.current = account;
      pending.current = null;
      if (account) void loadProfile(account);
      else setUser(null);
      setInitializing(false);
    });
    return () => { invalidate(); unsubscribe(); };
  }, [loadProfile]);

  const generation = authGeneration.current;
  const captured = session.current;
  const current = () => generation === authGeneration.current && auth.currentUser === captured;
  const owner = () => current() && !!captured && captured.uid === uid;
  const stale = { success: false, msg: sessionChanged };
  const busy = { success: false, msg: busyMessage };
  async function exclusive(work: () => Promise<{ success: boolean; msg?: string }>) {
    if (!current()) return stale;
    if (pending.current) return busy;
    const token = Symbol();
    pending.current = token;
    try { return await work(); }
    finally { if (pending.current === token) pending.current = null; }
  }

  const login = (email: string, password: string) => exclusive(async () => {
    if (captured) return stale;
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return { success: true };
    } catch (error) { return safeFailure(error, "login"); }
  });

  const signUp = (email: string, password: string, name: string) => exclusive(async () => {
    if (captured || nameError(name)) return { success: false };
    const issue = policyError(password,email);
    if (issue) return { success:false, msg:issue };
    const creating = createUserWithEmailAndPassword(auth, email.trim(), password)
      .then(({ user: account }) => ({ account, name: name.trim() }), () => null);
    registration.current = creating;
    const created = await creating;
    if (!created || auth.currentUser !== created.account) {
      if (registration.current === creating) registration.current = null;
      return { success: false, msg: "Check your details and connection, or try signing in." };
    }
    return { success: true };
  });

  const forgotPassword = (email: string) => exclusive(async () => {
    if (captured) return stale;
    if (!recoveryEmail.safeParse(email.trim()).success) return { success: false, msg: "Enter a valid email address." };
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return current() ? { success: true, msg: resetAccepted } : stale;
    } catch (error) { return current() ? safeFailure(error, "reset") : stale; }
  });

  const saveName = async (name: string) => (await exclusive(async () => {
    if (!owner() || !uid || nameError(name)) return stale;
    const result = await updateUser(uid, { name }, owner);
    if (!owner() || !result.success) return stale;
    profileRevision.current++;
    setUser(previous => previous?.uid === uid ? { ...previous, name: name.trim(), profileUnavailable: false } : previous);
    return { success: true };
  })).success;

  const verifyPassword = async (value: string) => (await exclusive(async () => {
    if (!owner() || !value || !captured?.email || !passwordAvailable(captured)) return stale;
    const email = captured.email;
    try {
      await reauthenticateWithCredential(captured, EmailAuthProvider.credential(email,value));
      return { success:owner() && captured.email === email && passwordAvailable(captured) };
    } catch { return { success:false }; }
  })).success;

  const updatePassword = (oldPassword: string, newPassword: string) => exclusive(async () => {
    if (!owner() || !captured?.email || !passwordAvailable(captured)) return stale;
    if (!oldPassword || newPassword === oldPassword || policyError(newPassword,captured.email)) return { success: false, msg: "Check both passwords." };
    const email = captured.email;
    try {
      await reauthenticateWithCredential(captured, EmailAuthProvider.credential(email, oldPassword));
    } catch (error) { return owner() ? safeFailure(error, "reauth") : stale; }
    if (!owner() || captured.email !== email || !passwordAvailable(captured)) return stale;
    try {
      await firebaseUpdatePassword(captured, newPassword);
      return owner() ? { success: true } : stale;
    } catch (error) { return owner() ? safeFailure(error, "password") : stale; }
  });

  const logout = () => exclusive(async () => {
    if (!owner()) return stale;
    try {
      await auth.signOut();
      return { success: auth.currentUser === null };
    } catch { return { success: false, msg: "Sign-out unconfirmed. Check your account and retry." }; }
  });

  const retryProfile = () => {
    if (captured && owner() && user?.profileUnavailable) void loadProfile(captured);
  };
  const contextValue: AuthContextType = { user, verifyPassword, retryProfile, saveName, login, signUp, forgotPassword, logout, updatePassword };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within a AuthProvider");
  }
  return context;
};
