import { policyError } from "./password-policy";
export type Notice = { kind: "success" | "info"; message: string };
export type Decision = {
  title: string; message: string; cancel: string; action: string;
  destructive?: boolean; accept: () => void; reject?: () => void;
};
export type FeedbackState = { toast?: Notice; dialog?: Decision };

// A single active decision and a single latest notice. Identity protects against stale events.
export function createFeedback(owner?: string) {
  let state: FeedbackState = {};
  let live = true;
  let exiting: Decision | undefined;
  const listeners = new Set<() => void>();
  function publish(next: FeedbackState) {
    state = next;
    listeners.forEach(fn => fn());
  }
  return {
    owner,
    snapshot: () => state,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    activate() { live = true; },
    dispose() { live = false; exiting = undefined; state = {}; listeners.clear(); },
    notify(toast: Notice) {
      if (!live || (state.toast?.kind === toast.kind && state.toast.message === toast.message)) return;
      publish({ ...state, toast: { ...toast } });
    },
    expire(toast: Notice) {
      if (live && toast === state.toast) publish({ ...state, toast: undefined });
    },
    ask(dialog: Decision) {
      if (!live || state.dialog) return false;
      publish({ dialog: { ...dialog } });
      return true;
    },
    decide(dialog: Decision, accept: boolean) {
      if (!live || state.dialog !== dialog || exiting) return;
      // Claim the decision before invoking user code. Exit only retires the surface.
      exiting = dialog;
      if (accept) dialog.accept();
      else dialog.reject?.();
    },
    retire(dialog: Decision) {
      if (!live || exiting !== dialog || state.dialog !== dialog) return;
      exiting = undefined;
      publish({ ...state, dialog: undefined });
    },
    settle(dialog: Decision, reason: "accept" | "cancel" | "back" | "backdrop") {
      this.decide(dialog, reason === "accept");
      this.retire(dialog);
    },
  };
}

export function dismissSheet(distance: number, velocity: number, height: number) {
  "worklet";
  return height > 0 && distance > 24 && velocity > -300 &&
    distance + Math.max(0, velocity) * 0.14 >= height * 0.35;
}

export function walletNameError(name: string) {
  return !name.trim() ? "Enter a wallet name." : name.trim().length > 80 ? "Use up to 80 characters." : "";
}

export function passwordError(old: string, next: string, repeat: string, email = "") {
  if (!old.trim() || !next.trim() || !repeat.trim()) return "Enter all three passwords.";
  if (next !== repeat) return "The new passwords do not match.";
  return old === next ? "Choose a different password." : policyError(next, email);
}

export const reviewHelp = {
  blocked: "This wallet has no verified currency. Its balance stays out of totals and changes are blocked until you check the opening balance and each entry.",
};

export function outcome(result: { success: boolean; msg?: string } | undefined, label: string) {
  if (result?.success) return { kind: "success" as const, message: label };
  const msg = result?.msg ?? "";
  if (/insufficient|negative|overdraft|enough funds/i.test(msg))
    return { kind: "error" as const, message: "Insufficient balance. Check the wallet and amount before continuing." };
  if (/transaction changed|revision/i.test(msg))
    return { kind: "error" as const, message: "This transaction changed. Reopen the latest entry and review it before saving." };
  if (/unconfirmed|provenance/i.test(msg)) return { kind: "error" as const, message: reviewHelp.blocked };
  if (/already created a different wallet/i.test(msg))
    return { kind: "error" as const, message: "This request already created a wallet. Check your wallets before starting another." };
  if (/permission|sign in|not authorized/i.test(msg))
    return { kind: "error" as const, message: "Check your signed-in account and access before retrying." };
  return { kind: "critical" as const, message: "Could not verify this change. Reconnect and check your wallets and history before retrying." };
}
