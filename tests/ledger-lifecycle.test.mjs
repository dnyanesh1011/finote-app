import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { useHistory, useReportFeed } from "../hooks/use-ledger";

const env = vi.hoisted(() => ({ feeds: [], remove: vi.fn() }));
vi.mock("@/config/firebase", () => ({ firestore: {} }));
vi.mock("react-native", () => ({
  AppState: { addEventListener: () => ({ remove: env.remove }) },
}));
vi.mock("firebase/firestore", () => ({
  collection: (_, name) => name, query: (name, ...filters) => ({ name, filters }),
  Timestamp: { fromMillis: n => n }, where: (...args) => args, orderBy: (...args) => args,
  onSnapshot(query, options, next) {
    const stop = vi.fn();
    env.feeds.push({ query, next: id => next({ docs: [{ id, data: () => ({}) }] }), stop });
    return stop;
  },
}));

function Probe({ uid, wallet, period }) {
  const history = useHistory(uid, wallet);
  const { feed } = useReportFeed(uid, period);
  return h("View", { history: history.data.map(t => t.id), report: feed.data.map(t => t.id) });
}

it("switches only the required feed and ignores obsolete wallet, period and UID callbacks", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let tree;
  function show(uid, wallet, period) {
    const node = h(Probe, { uid, wallet, period });
    act(() => { if (tree) tree.update(node); else tree = create(node); });
  }
  try {
    show("a", "one", "weekly");
    const [oldWallet, oldPeriod] = env.feeds;
    expect(oldWallet.query.filters).toEqual([["uid", "==", "a"], ["walletId", "==", "one"]]);
    expect(oldPeriod.query.filters[0]).toEqual(["uid", "==", "a"]);
    show("a", "two", "weekly");
    expect(oldWallet.stop).toHaveBeenCalledOnce();
    expect(oldPeriod.stop).not.toHaveBeenCalled();
    show("a", "two", "monthly");
    expect(oldPeriod.stop).toHaveBeenCalledOnce();
    expect(env.feeds).toHaveLength(4);
    act(() => {
      env.feeds[2].next("current-wallet");
      env.feeds[3].next("current-period");
      oldWallet.next("obsolete");
      oldPeriod.next("obsolete");
    });
    expect(tree.toJSON().props).toEqual({ history: ["current-wallet"], report: ["current-period"] });
    show("b", undefined, "yearly");
    act(() => env.feeds[3].next("other-user"));
    expect(tree.toJSON().props).toEqual({ history: [], report: [] });
    show("", undefined, "yearly");
    expect(env.feeds).toHaveLength(5);
    for (const feed of env.feeds) expect(feed.stop).toHaveBeenCalledOnce();
  } finally {
    act(() => tree.unmount());
    vi.unstubAllGlobals();
  }
  expect(env.remove).toHaveBeenCalledOnce();
});
