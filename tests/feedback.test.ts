import { expect, it, vi } from "vitest";
import { createFeedback, dismissSheet, outcome, passwordError, reviewHelp, walletNameError } from "../utils/feedback";
import { parseFinancialInput } from "../utils/money";

const request = () => ({ title: "Discard?", message: "Review first", cancel: "Keep", action: "Discard",
  accept: vi.fn(), reject: vi.fn(), destructive: true });

it.each(["back", "backdrop", "cancel"] as const)("never treats %s as confirmation", reason => {
  const store = createFeedback();
  const decision = request();
  store.ask(decision);
  const current = store.snapshot().dialog!;
  store.settle(current, reason);
  store.settle(current, "accept");
  expect(decision.reject).toHaveBeenCalledTimes(1);
  expect(decision.accept).not.toHaveBeenCalled();
});

it("serializes decisions, even on rapid repeat or an old callback", () => {
  const store = createFeedback();
  const first = request();
  store.ask(first);
  const pending = store.snapshot().dialog!;
  expect(store.ask(request())).toBe(false);
  store.settle(pending, "accept");
  store.ask(request());
  store.settle(pending, "accept");
  expect(first.accept).toHaveBeenCalledTimes(1);
  expect(store.snapshot().dialog).toBeDefined();
});

it("coalesces identical notices and prevents stale expiry from consuming a newer notice", () => {
  const store = createFeedback();
  const listen = vi.fn();
  const stop = store.subscribe(listen);
  for (let i = 0; i < 50; i++) store.notify({ kind: "info", message: "A" });
  expect(listen).toHaveBeenCalledTimes(1);
  const old = store.snapshot().toast!;
  store.notify({ kind: "success", message: "B" });
  store.expire(old);
  expect(store.snapshot().toast?.message).toBe("B");
  store.ask(request());
  expect(store.snapshot().toast).toBeUndefined();
  stop();
});

it("invalidates notices, callbacks and late results across an account switch", () => {
  const store = createFeedback("a");
  const action = request();
  store.ask(action);
  const pending = store.snapshot().dialog!;
  store.dispose();
  store.settle(pending, "accept");
  store.notify({ kind: "success", message: "Late" });
  expect(store.snapshot()).toEqual({});
  expect(action.accept).not.toHaveBeenCalled();
  expect(createFeedback("b").snapshot()).toEqual({});
});

it("keeps unknown financial outcomes persistent and never reflects raw error content", () => {
  expect(outcome(undefined, "Saved").kind).toBe("critical");
  expect(outcome({ success: false, msg: "Save status unknown. secret" }, "Saved").message).not.toMatch(/secret|Saved/);
  expect(outcome({ success: false, msg: "Insufficient balance" }, "Saved").message).toMatch(/balance/);
  expect(outcome({ success: false, msg: "Transaction changed" }, "Saved").message).toMatch(/latest/);
  expect(outcome({ success: true }, "Saved")).toEqual({ kind: "success", message: "Saved" });
});

it("explains historical exclusion without revealing amounts or assigning currency", () => {
  expect(outcome({ success: false, msg: "unconfirmed" }, "").message).toBe(reviewHelp.blocked);
  expect(reviewHelp.blocked).toMatch(/opening balance/);
  expect(reviewHelp.blocked).not.toMatch(/INR|USD|[0-9]/);
});

it("validates inline without rounding or echoing password details", () => {
  expect(() => parseFinancialInput("0.291")).toThrow(/decimal/);
  expect(walletNameError("  ")).toBeTruthy();
  expect(walletNameError("A".repeat(81))).toBeTruthy();
  expect(walletNameError("Test")).toBe("");
  expect(passwordError("old", "123456", "654321")).toMatch(/match/);
  expect(passwordError("old", "123", "123")).toMatch(/8/);
  expect(passwordError("old", "123456", "123456")).toBeTruthy();
  expect(passwordError("old", "Cedar9River", "Cedar9River")).toBe("");
});

it("requires distance or intentional downward velocity and respects reversal", () => {
  expect(dismissSheet(20, 3000, 500)).toBe(false);
  expect(dismissSheet(120, 0, 500)).toBe(false);
  expect(dismissSheet(120, 650, 500)).toBe(true);
  expect(dismissSheet(300, -500, 500)).toBe(false);
  expect(dismissSheet(300, 0, 500)).toBe(true);
});
