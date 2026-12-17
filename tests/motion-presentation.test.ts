import { describe, expect, it, vi } from "vitest";
import { enterCurve, exitCurve, refinement, settleProgress, settleTiming } from "../utils/motion-profile";
import { amountText, balanceType } from "../components/ui/amount";
import { feedbackMotion, layoutFor, motion } from "../components/ui/tokens";
import { SUPPORTED_CURRENCY_CODES } from "../utils/money";
import { createFeedback } from "../utils/feedback";
import { exitGate, swipe, swipeBounds } from "../utils/navigation-policy";

describe("motion candidate", () => {
  it("retains accepted thresholds and uses short non-bouncing interaction profiles", () => {
    expect(swipe.inset).toBe(28);
    expect(swipeBounds(184)).toEqual({ left: -28, width: 64 });
    expect(swipeBounds(400)).toEqual({ left: -28, width: 172 });
    expect(feedbackMotion.dialog).toBe(210);
    expect(feedbackMotion.hold).toBe(3400);
    expect(refinement.selection).toBeLessThan(refinement.content);
    expect(refinement.content).toBeLessThan(motion.standard);
    for (const config of [refinement.press, refinement.release]) {
      expect(config.overshootClamping).toBe(true);
      expect(config.damping / (2 * Math.sqrt(config.mass * config.stiffness))).toBeGreaterThan(0.85);
    }
  });
  it("never overshoots or reverses and ends at rest", () => {
    for (const ease of [enterCurve, exitCurve, ...[-10, 0, 1, 3, 20].map(s => (t: number) => settleProgress(t, s))]) {
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
      expect(1 - ease(0.9999)).toBeLessThan(0.000001);
      for (let i = 1; i <= 100; i++) expect(ease(i / 100)).toBeGreaterThanOrEqual(ease((i - 1) / 100));
    }
  });
  it.each([250, 1000, 4500])("matches incoming release velocity %i and retargets from current position", speed => {
    const distance = 180;
    const timing = settleTiming(distance, 400, speed, 210);
    const initial = distance * timing.easing(0.000001) * 1000 / (0.000001 * timing.duration);
    expect(initial).toBeCloseTo(speed, 1);
    const x = distance * timing.easing(0.4);
    const reverse = settleTiming(x, 400, 0, 210);
    expect(x * (1 - reverse.easing(0))).toBe(x);
    expect(x * (1 - reverse.easing(1))).toBe(0);
    expect(reverse.duration).toBeLessThan(210);
    expect(settleTiming(0, 400, speed, 210).duration).toBe(0);
  });
  it("settles a destructive decision synchronously, retains its exit and ignores stale retirement", () => {
    const store = createFeedback("one");
    const gate = exitGate();
    const request = { title: "Test", action: "Proceed", message: "Check", cancel: "Cancel", accept: vi.fn(() => gate.begin()) };
    store.ask(request);
    const first = store.snapshot().dialog!;
    store.decide(first, true);
    store.decide(first, true);
    expect(request.accept).toHaveBeenCalledOnce();
    expect(gate.request()).toBe("block");
    expect(store.snapshot().dialog).toBe(first);
    expect(store.ask(request)).toBe(false);
    store.retire(first);
    expect(store.ask(request)).toBe(true);
    store.retire(first);
    expect(store.snapshot().dialog).toBeDefined();
    store.dispose();
    expect(store.snapshot().dialog).toBeUndefined();
  });
  it("cancels without discarding a draft or accepting on exit", () => {
    const store = createFeedback();
    const gate = exitGate();
    gate.dirty = true;
    expect(gate.request()).toBe("ask");
    const accept = vi.fn();
    store.ask({ title: "Discard?", action: "Discard", message: "Draft", cancel: "Keep", accept, reject: () => gate.decide(false) });
    const current = store.snapshot().dialog!;
    store.decide(current, false);
    store.retire(current);
    expect(gate.request()).toBe("ask");
    expect(accept).not.toHaveBeenCalled();
  });
});

it("normalizes only displayed zero in all currencies and preserves negative cents", () => {
  for (const currency of SUPPORTED_CURRENCY_CODES) {
    for (const minor of [0, -0]) {
      expect(amountText({ minor, currency, direction: "expense" })).toBe(currency + " 0.00");
      expect(amountText({ minor, currency, direction: "income" })).toBe(currency + " 0.00");
      expect(amountText({ minor, currency })).toBe(currency + " 0.00");
    }
    expect(amountText({ minor: -1, currency })).toBe("\u2212" + currency + " 0.01");
  }
});
it("adapts display type to narrow and high-scale layouts without changing the formatted value", () => {
  const large = amountText({ minor: 7036874417766399, currency: "INR" });
  expect(large).toBe("INR 7,03,68,74,41,77,663.99");
  for (const width of [320, 360, 412, 720]) {
    for (const scale of [1, 1.5, 2]) {
      const layout = layoutFor(width, scale);
      const spec = balanceType(large, layout.contentWidth - 48, scale);
      expect(spec.fontSize).toBeGreaterThanOrEqual(20);
      expect(spec.lineHeight).toBeGreaterThan(spec.fontSize);
    }
  }
  expect(balanceType(large, 250, 2).fontSize).toBeLessThan(balanceType("INR 1.00", 250, 1).fontSize);
});
