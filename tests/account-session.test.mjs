import React, { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { AuthProvider, useAuth } from "../context/auth-context";
import { nameError, resetAccepted, safeFailure } from "../utils/account-security";

const env = vi.hoisted(() => ({
  login: vi.fn(), register: vi.fn(), auth: { currentUser: null, signOut: vi.fn() }, reauth: vi.fn(), update: vi.fn(), reset: vi.fn(),
  save: vi.fn(), profile: vi.fn(), router: { replace: vi.fn() },
}));
vi.mock("@/config/firebase", () => ({ auth: env.auth, firestore: {} }));
vi.mock("expo-router", () => ({ useRouter: () => env.router }));
vi.mock("@/services/user-profile", () => ({ ensureUserProfile: env.profile }));
vi.mock("@/services/user-service", () => ({ updateUser: env.save }));
vi.mock("firebase/auth", () => ({
  signInWithEmailAndPassword:env.login, createUserWithEmailAndPassword: env.register,
  onAuthStateChanged: (_, callback) => { env.emit = callback; return vi.fn(); },
  EmailAuthProvider: { credential: email => ({ email }) }, reauthenticateWithCredential: env.reauth,
  updatePassword: env.update, sendPasswordResetEmail: env.reset,
}));
const account = uid => ({ uid, email: uid + "@example.invalid", displayName: "Local", emailVerified: false,
  providerData: [{ providerId: "password" }] });
let api, tree;
function Read() { api = useAuth(); return null; }
const sign = user => act(async () => { env.auth.currentUser = user; env.emit(user); });
beforeEach(async () => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.resetAllMocks();
  env.auth.currentUser = null;
  env.profile.mockResolvedValue({ email: "fake", name: "Sample", emailVerified: true, passwordLinked: false });
  await act(async () => { tree = create(h(AuthProvider, {}, h(Read))); });
  await sign(account("one"));
});
afterEach(async () => { await act(async () => tree.unmount()); vi.unstubAllGlobals(); });

it("uses Auth identity even when stored profile fields disagree", () => {
  expect(api.user).toMatchObject({ name: "Sample", email: "one@example.invalid", emailVerified: false, passwordLinked: true });
});
it("waits for authoritative name acknowledgement and rejects a duplicate", async () => {
  const ack = Promise.withResolvers();
  env.save.mockReturnValue(ack.promise);
  const result = api.saveName("New name");
  expect(await api.saveName("Other")).toBe(false);
  expect(env.save).toHaveBeenCalledOnce();
  expect(api.user.name).toBe("Sample");
  await act(async () => { ack.resolve({ success: true }); expect(await result).toBe(true); });
  expect(api.user.name).toBe("New name");
  expect(env.router.replace).toHaveBeenCalledOnce();
});
it("rejects invalid names before writing and preserves saved identity on failure", async () => {
  for (const value of [" ", "A".repeat(81), "test\nname", "\u202eA", "---"]) {
    expect(nameError(value)).toBeTruthy();
    expect(await api.saveName(value)).toBe(false);
  }
  expect(env.save).not.toHaveBeenCalled();
  expect(nameError("  Amara K  ")).toBe("");
  env.save.mockResolvedValue({ success: false });
  expect(await api.saveName("Unsaved")).toBe(false);
  expect(api.user.name).toBe("Sample");
});
it("ignores late profile and save completions on account replacement", async () => {
  const read = Promise.withResolvers(), write = Promise.withResolvers();
  env.profile.mockReturnValueOnce(read.promise);
  await sign(account("two"));
  env.save.mockReturnValueOnce(write.promise);
  const result = api.saveName("Previous");
  await sign(account("three"));
  await act(async () => { read.resolve({ name: "Stale" }); write.resolve({ success: true }); expect(await result).toBe(false); });
  expect(api.user).toMatchObject({ uid: "three", name: "Sample" });
});
it("checks session again after reauth, even when signed back into the same UID", async () => {
  const ack = Promise.withResolvers();
  env.reauth.mockReturnValue(ack.promise);
  const request = api.updatePassword("current", "Cedar9River");
  expect((await api.logout()).success).toBe(false);
  expect((await api.updatePassword("current", "Cedar9River")).success).toBe(false);
  expect(env.reauth).toHaveBeenCalledOnce();
  await sign(null);
  await sign(account("one"));
  ack.resolve();
  expect((await request).success).toBe(false);
  expect(env.update).not.toHaveBeenCalled();
});
it("rejects unsupported sign-in methods", async () => {
  await sign({ ...account("other"), providerData: [] });
  expect((await api.updatePassword("current", "Cedar9River")).success).toBe(false);
  expect(env.reauth).not.toHaveBeenCalled();
});
it("only requests a password update after a successful reauthentication", async () => {
  env.reauth.mockRejectedValueOnce({ code: "auth/wrong-password", message: "sensitive" });
  expect((await api.updatePassword("current", "Cedar9River")).msg).toMatch(/current password/);
  expect(env.update).not.toHaveBeenCalled();
  env.update.mockRejectedValueOnce({ code: "auth/network-request-failed" });
  expect((await api.updatePassword("current", "Cedar9River")).msg).toMatch(/unconfirmed/);
  expect(env.reauth).toHaveBeenCalledWith(env.auth.currentUser, { email: "one@example.invalid" });
  expect((await api.updatePassword("current", "Cedar9River")).success).toBe(true);
});
it("suppresses success if identity changes during password acknowledgement", async () => {
  const ack = Promise.withResolvers();
  env.update.mockReturnValue(ack.promise);
  const result = api.updatePassword("current", "Cedar9River");
  await Promise.resolve();
  expect(env.update).toHaveBeenCalledOnce();
  await sign(account("two"));
  ack.resolve();
  expect((await result).success).toBe(false);
});
it("does not clear a replacement identity when sign-out resolves late", async () => {
  const ack = Promise.withResolvers();
  env.auth.signOut.mockReturnValueOnce(ack.promise);
  const result = api.logout();
  expect((await api.logout()).success).toBe(false);
  await sign(account("next"));
  ack.resolve();
  expect((await result).success).toBe(false);
  expect(api.user.uid).toBe("next");
  expect(env.auth.signOut).toHaveBeenCalledOnce();
});
it("limits recovery to signed-out requests with a valid address and neutral acknowledgement", async () => {
  expect((await api.forgotPassword("one@example.invalid")).success).toBe(false);
  await sign(null);
  expect((await api.forgotPassword("bad")).success).toBe(false);
  expect(env.reset).not.toHaveBeenCalled();
  env.reset.mockRejectedValueOnce({ code: "auth/user-not-found" });
  const unknown = await api.forgotPassword("unknown@example.invalid");
  expect(unknown).toEqual(await api.forgotPassword("one@example.invalid"));
  expect(unknown.msg).toBe(resetAccepted);
});
it.each([["auth/too-many-requests", /Wait/], ["auth/requires-recent-login", /Sign in/],
  ["auth/user-token-expired", /Sign in/], ["auth/weak-password", /stronger/],
  ["auth/network-request-failed", /unconfirmed/]])("redacts failures for %s", (code, match) => {
    const result = safeFailure({ code, message: "secret" }, "password");
    expect(result.msg).toMatch(match);
    expect(result.msg).not.toContain("secret");
  });

it("recovers profile loading without adding another Auth listener or replacing the route", async () => {
  env.profile.mockRejectedValueOnce(new Error("offline"));
  await sign(account("retry"));
  expect(api.user.profileUnavailable).toBe(true);
  const calls = env.router.replace.mock.calls.length;
  await act(async () => api.retryProfile());
  expect(api.user.profileUnavailable).toBeFalsy();
  expect(api.user.name).toBe("Sample");
  expect(env.router.replace).toHaveBeenCalledTimes(calls);
});

it("hydrates registration exactly once when Auth observes sign-up before the response", async () => {
  await sign(null);
  env.profile.mockClear();
  const identity = account("new");
  const result = Promise.withResolvers();
  env.register.mockReturnValueOnce(result.promise);
  const creating = api.signUp(identity.email, "Cedar9River", "New name");
  await sign(identity);
  expect(env.profile).not.toHaveBeenCalled();
  await act(async () => { result.resolve({ user: identity }); await creating; });
  expect(env.profile).toHaveBeenCalledOnce();
  expect(env.profile.mock.calls[0][2]).toBe("New name");
});
it("keeps legacy login independent of registration requirements",async()=>{
  await sign(null);
  expect((await api.signUp("a@example.invalid","legacy","Sample")).success).toBe(false);
  expect((await api.login("a@example.invalid","legacy")).success).toBe(true);
  expect(env.login).toHaveBeenCalledOnce();
});
it("invalidates pending unlock verification after replacement",async()=>{
  await sign(account("one"));
  const ack=Promise.withResolvers();
  env.reauth.mockReturnValueOnce(ack.promise);
  const verification=api.verifyPassword("current");
  await sign(null);
  ack.resolve();
  expect(await verification).toBe(false);
});

it("releases the request lock after Auth interruption and ignores late recovery after login",async()=>{
  await sign(null);
  const email=account("one").email;
  env.login.mockRejectedValueOnce({code:"auth/network-request-failed",message:"internal transport detail"});
  const result=await api.login(email,"fixture");
  expect(result).toMatchObject({success:false,msg:expect.stringMatching(/connection/i)});
  expect(result.msg).not.toContain("internal");
  const deferred=Promise.withResolvers();
  env.reset.mockReturnValueOnce(deferred.promise);
  const pending=api.forgotPassword(email);
  await sign(account("two"));
  deferred.resolve();
  expect((await pending).success).toBe(false);
  expect(api.user.uid).toBe("two");
});
