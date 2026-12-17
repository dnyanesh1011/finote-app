import "./ledger-hosts.mjs";
import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { CurrencyReview } from "../dev/currency-review";
import { auth } from "../dev/local-firebase";
import { Picker } from "../components/ledger";
import { Button } from "../components/ui/controls";

vi.mock("../dev/local-firebase", () => ({
  host: "127.0.0.1", session: "test", auth: { currentUser: {
    uid: "owner", email: "historical-test@example.invalid", getIdToken: vi.fn(async () => "synthetic"),
  } },
}));

it("requires three choices and review, supports cancellation, and ignores an account switch", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const user = auth.currentUser;
  const fetch = vi.fn(async () => ({ ok: true, json: async () => ({
    review: "local", plan: { walletId: "owner-0", name: "Sample", opening: 0, income: 500, expense: 25,
      balance: 475, rows: ["income", "expense"].map((type, id) => ({ id, type, date: "2026-12-01", amount: id ? 25 : 500 })) },
  }) }));
  vi.stubGlobal("fetch", fetch);
  let tree;
  const button = label => tree.root.findAllByType(Button).find(n => n.props.label === label);
  const press = label => act(async () => button(label).props.onPress());
  const choose = (index, code) => act(async () => tree.root.findAllByType(Picker)[index].props.onChange(code));
  try {
    await act(async () => { tree = create(h(CurrencyReview, { wallet: { uid: "owner", id: "owner-0" } })); });
    await press("Review historical currency");
    expect(button("Review changes").props.disabled).toBe(true);
    await choose(0, "INR");
    await choose(1, "INR");
    await choose(2, "EUR");
    expect(button("Review changes").props.disabled).toBe(true);
    await choose(2, "INR");
    expect(button("Review changes").props.disabled).toBe(false);
    await press("Review changes");
    expect(button("Confirm INR")).toBeTruthy();
    await press("Cancel");
    expect(fetch).toHaveBeenCalledTimes(1);
    await press("Review historical currency");
    for (const i of [0, 1, 2]) await choose(i, "INR");
    await press("Review changes");
    auth.currentUser = { ...user, uid: "other" };
    await press("Confirm INR");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls.every(([url]) => url.endsWith("/review/historical"))).toBe(true);
  } finally {
    auth.currentUser = user;
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});
