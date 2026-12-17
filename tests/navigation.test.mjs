import { act, createElement as h, useState } from "react";
import { create } from "react-test-renderer";
import { afterEach, expect, it, vi } from "vitest";
import { canPan, completeSwipe, eligible, exitGate } from "../utils/navigation-policy";
import { ExitContext, useDraftExit } from "../hooks/use-draft-exit";

it("requires signed-in nested history and rejects auth and tab roots", () => {
  const edit = "(modals)/transaction-modal";
  expect(eligible(edit, "(tabs)", "a")).toBe(true);
  expect(eligible(edit, "(modals)/wallet-detail", "a")).toBe(true);
  expect(eligible(edit, "(auth)/login", "a")).toBe(false);
  expect(eligible(edit, "(tabs)", undefined)).toBe(false);
  expect(eligible(edit, undefined, "a")).toBe(false);
  expect(eligible("(tabs)", edit, "a")).toBe(false);
  expect(eligible("(auth)/login", "(tabs)", "a")).toBe(false);
});

it.each([320, 360, 412, 600])("distinguishes deliberate distance and flicks from corrections at %i dp", width => {
  expect(completeSwipe(width * 0.44, 0, width)).toBe(false);
  expect(completeSwipe(width * 0.46, 0, width)).toBe(true);
  expect(completeSwipe(30, 3000, width)).toBe(false);
  expect(completeSwipe(width * 0.2, width * 2, width)).toBe(true);
  expect(completeSwipe(width * 0.8, -650, width)).toBe(false);
});

it("disables the pan under reduced motion, keyboard, blur or ineligible history", () => {
  expect(canPan(true, true, false, false)).toBe(true);
  for (const args of [[false,true,false,false],[true,false,false,false],[true,true,true,false],[true,true,false,true]])
    expect(canPan(...args)).toBe(false);
});

it("locks concurrent back and submission attempts across a discard decision", () => {
  const gate = exitGate();
  gate.dirty = true;
  expect(gate.request()).toBe("ask");
  expect(gate.request()).toBe("block");
  expect(gate.begin()).toBe(false);
  expect(gate.decide(true)).toBe(true);
  expect(gate.decide(true)).toBe(false);
  expect(gate.request()).toBe("block");
  expect(gate.begin()).toBe(false);
});

afterEach(() => vi.unstubAllGlobals());

it("retains mounted draft on cancellation, blocks pending exits and permits one acknowledged exit", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const gate = exitGate();
  const updates = [];
  const unsubscribe = gate.subscribe(() => updates.push(gate.busy()));
  let form, tree;
  function Editor() {
    const [amount, change] = useState("");
    form = { amount, change, ...useDraftExit(!!amount) };
    return null;
  }
  await act(async () => { tree = create(h(ExitContext.Provider, { value: gate }, h(Editor))); });
  await act(async () => form.change("0.29"));
  expect(gate.request()).toBe("ask");
  expect(gate.decide(false)).toBe(false);
  expect(form.amount).toBe("0.29");
  expect(form.begin()).toBe(true);
  expect(form.begin()).toBe(false);
  expect(gate.request()).toBe("block");
  form.retry();
  expect(gate.request()).toBe("ask");
  gate.decide(false);
  expect(form.begin()).toBe(true);
  form.saved();
  unsubscribe();
  expect(updates).toEqual([true, false, true, false]);
  expect(gate.request()).toBe("leave");
  expect(gate.request()).toBe("block");
  await act(async () => tree.unmount());
});

it("cleans up the old draft and lock when the owner stack is replaced", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let form, gate, tree;
  function Stack() {
    [gate] = useState(exitGate);
    return h(ExitContext.Provider, { value: gate }, h(Editor));
  }
  function Editor() {
    const [name, change] = useState("");
    form = { name, change, ...useDraftExit(!!name) };
    return null;
  }
  await act(async () => { tree = create(h(Stack, { key: "a" })); });
  await act(async () => form.change("owner A"));
  const old = form, previous = gate;
  old.begin();
  await act(async () => tree.update(h(Stack, { key: "b" })));
  expect(previous.dirty).toBe(false);
  expect(form.name).toBe("");
  expect(form.begin()).toBe(true);
  old.saved();
  expect(gate.request()).toBe("block");
  await act(async () => tree.unmount());
});
