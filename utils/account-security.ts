import { z } from "zod";

export function nameError(value: string) {
  const name = value.trim();
  if (!name) return "Enter a display name.";
  if (name.length > 80) return "Use at most 80 characters.";
  if (/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u.test(name) || !/[\p{L}\p{N}]/u.test(name))
    return "Use a name with letters or numbers, without control characters.";
  return "";
}

export const resetAccepted = "If this address is eligible, check your inbox and spam folder for instructions. Delivery is not confirmed.";
export const sessionChanged = "Your session changed. Sign in again before continuing.";
export const busyMessage = "Another account request is in progress. Please wait.";
export const recoveryEmail = z.email();

export function safeFailure(error: unknown, stage: "reset" | "reauth" | "password" | "login") {
  const code = (error as { code?: string } | null)?.code;
  if (stage === "reset" && ["auth/user-not-found", "auth/user-disabled", "auth/invalid-credential"].includes(code ?? ""))
    return { success: true, msg: resetAccepted };
  let msg = "Unable to confirm this request. Check your connection and try again.";
  switch (code) {
    case "auth/too-many-requests": msg = "Too many attempts. Wait before trying again."; break;
    case "auth/invalid-email": msg = "Enter a valid email address."; break;
    case "auth/user-token-expired": case "auth/invalid-user-token": case "auth/user-disabled":
    case "auth/user-mismatch": case "auth/requires-recent-login": case "auth/user-not-found":
      msg = sessionChanged; break;
    case "auth/password-does-not-meet-requirements": case "auth/weak-password":
      msg = "Choose a stronger password. Try a longer mix of uppercase, lowercase, numbers and symbols."; break;
    case "auth/wrong-password": case "auth/invalid-credential": case "auth/invalid-login-credentials":
      if (stage === "reauth") msg = "Check your current password. If forgotten, sign out and use Forgot password.";
      break;
    default:
      if (stage === "password") msg = "Password change unconfirmed. Reconnect and try signing in with the new password before retrying or requesting a reset.";
  }
  return { success: false, msg };
}

export function passwordAvailable(account: { email?: string | null; providerData?: { providerId: string }[] }) {
  return !!account.email && !!account.providerData?.some(p => p.providerId === "password");
}
