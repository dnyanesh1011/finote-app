import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { it, expect, vi } from "vitest";
import { useSubmission } from "../hooks/use-submission";

it("locks same-tick save/delete and successful exits, allows retry and rejects stale callbacks", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let gate, tree, focused = true;
  function Form({ owner }) {
    gate = useSubmission(owner, () => focused);
    return null;
  }
  try {
    await act(async () => { tree = create(h(Form, { owner: "one" })); });
    const pending = gate;
    expect(gate.begin()).toBe(true);
    expect(gate.begin()).toBe(false);
    gate.retry();
    expect(gate.begin()).toBe(true);
    await act(async () => tree.update(h(Form, { owner: "one" })));
    expect(gate.begin()).toBe(false);
    focused = false;
    expect(pending.active()).toBe(false);
    focused = true;
    await act(async () => tree.update(h(Form, { owner: "two" })));
    expect(pending.active()).toBe(false);
    expect(gate.valid).toBe(false);
    await act(async () => tree.update(h(Form, { key: "fresh", owner: "two" })));
    expect(gate.begin()).toBe(true);
    await act(async () => tree.unmount());
    expect(gate.active()).toBe(false);
  } finally { vi.unstubAllGlobals(); }
});
