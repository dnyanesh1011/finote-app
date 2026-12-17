import { motionProbe } from "./ledger-hosts.mjs";
import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { AccountVisibility } from "../context/preferences";
import { Ledger } from "../components/ledger";
import { AnalyticsPanels } from "../components/statistics-charts";
import { Statistics } from "../components/statistics";
import { ledgerFixtures, instant } from "../dev/ledger-fixtures";
const feed = { loading: false, error: null, retry: vi.fn() };
it("selects a different bucket without reformatting monetary values", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const { wallets, data } = ledgerFixtures(100);
  const format = vi.spyOn(Number.prototype, "toLocaleString");
  let tree;
  try {
    await act(async () => { tree = create(h(Statistics, { wallets: { ...feed, data: wallets },
      transactions: { ...feed, data }, period: "weekly", now: instant })); });
    const bucket = tree.root.findAllByType("div").find(n => n.props["aria-label"]?.includes(", income INR"));
    expect(bucket).toBeTruthy();
    expect(format.mock.calls.length).toBeGreaterThan(0);
    format.mockClear();
    await act(async () => bucket.props.onClick());
    expect(format).not.toHaveBeenCalled();
  } finally {
    format.mockRestore();
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});

it("shares selection across income, expense and net plots, honors reduced motion and updates filters", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const { wallets, data } = ledgerFixtures(1000);
  let tree;
  const change = vi.fn();
  const render = period => h(Statistics, { wallets: { ...feed, data: wallets },
    transactions: { ...feed, data }, period, change, now: instant });
  const buttons = () => tree.root.findAllByType("div").filter(n => n.props.role === "button");
  const named = text => buttons().find(n => n.props["aria-label"]?.includes(text));
  const press = node => act(async () => node.props.onClick());
  const plots = () => tree.root.findAllByType("span").filter(n => n.props["data-points"]);
  try {
    motionProbe.reduced = true;
    motionProbe.tick.mockClear();
    await act(async () => { tree = create(render("weekly")); });
    expect(tree.root.findAllByProps({ "data-enter": "reveal" })).toHaveLength(0);
    expect(plots()[0].props["data-points"].split(" ")).toHaveLength(7);
    const first = named(", income INR");
    const date = first.props["aria-label"].split(",")[0];
    await press(first);
    expect(named(date + ", net cash flow").props["aria-selected"]).toBe(true);
    expect(motionProbe.tick).toHaveBeenCalledOnce();
    await press(named("Next interval"));
    expect(first.props["aria-selected"]).toBe(false);
    await press(named("Wallet, All wallets"));
    await press(named("Everyday"));
    expect(named("Wallet, Everyday")).toBeTruthy();
    await press(named("Currency, INR"));
    await press(named("USD"));
    expect(named(", income USD")).toBeTruthy();
    expect(named(", income INR")).toBeUndefined();
    await press(tree.root.findAllByType("div").filter(n => n.props.role === "radio")[1]);
    expect(change).toHaveBeenCalledWith("monthly");
    motionProbe.reduced = false;
    await act(async () => tree.update(render("monthly")));
    expect(plots()[0].props["data-points"].split(" ")).toHaveLength(12);
    expect(tree.root.findAllByProps({ "data-enter": "reveal" }).length).toBeGreaterThan(0);
    await act(async () => tree.update(render("yearly")));
    expect(plots()).toHaveLength(1);
    expect(plots()[0].props["data-points"].split(" ")).toHaveLength(12);
    expect(tree.root.findAllByType("span").filter(n => n.props["data-height"]).length).toBeLessThanOrEqual(26);
  } finally {
    motionProbe.reduced = false;
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});
it("selects an exact category share and removes plots and accessible amounts when masked", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const { wallets, data } = ledgerFixtures(1);
  const rows = [data[0], ...["rent", "groceries"].map((category, i) => ({
    ...data[0], id: "expense-" + i, type: "expense", category, amountMinorUnits: (i + 1) * 100,
  }))];
  const stats = h(Statistics, { wallets: { ...feed, data: wallets }, transactions: { ...feed, data: rows },
    period: "weekly", now: instant });
  let tree;
  try {
    await act(async () => { tree = create(stats); });
    const rent = tree.root.findByProps({ "aria-label": "rent, 33.3%, INR 1.00" });
    expect(rent.props["aria-selected"]).toBe(false);
    await act(async () => rent.props.onClick());
    expect(rent.props["aria-selected"]).toBe(true);
    expect(tree.root.findByProps({ "aria-label": "Total expenses INR 3.00, rent, 33.3%, INR 1.00" })).toBeTruthy();
    const storage = { getItem: async () => "true", setItem: async () => {} };
    await act(async () => tree.update(h(AccountVisibility, { uid: "demo", storage }, stats)));
    const hidden = JSON.stringify(tree.toJSON());
    expect(hidden).toContain("charts are hidden");
    expect(hidden).not.toContain("INR 3.00");
    expect(hidden).not.toContain("data-points");
    expect(hidden).not.toContain("33.3%");
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});
it("uses one UTC scope for history, summaries, categories and plots across a year boundary", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const { wallets, data } = ledgerFixtures(1);
  const rows = ["2026-01-01T00:00:00Z", "2025-12-31T23:59:59.999Z"].map((stamp, i) => ({
    ...data[0], id: String(i), date: new Date(stamp), type: "expense", category: "rent",
    amountMinorUnits: (i + 1) * 100, amount: i + 1,
  }));
  const render = period => h(Statistics, { wallets: { ...feed, data: wallets },
    transactions: { ...feed, data: rows }, period, now: new Date("2026-01-10T00:00:00Z") });
  let tree;
  const check = (expected, expense) => {
    const { items, result } = tree.root.findByType(AnalyticsPanels.type).props;
    expect(tree.root.findByType(Ledger).props.items).toBe(items);
    expect(items).toEqual(expected);
    expect(result.net).toBe(-expense);
    expect(result.categories).toEqual([["rent", expense]]);
    expect(JSON.stringify(tree.toJSON())).toContain("Total expenses INR " + (expense / 100).toFixed(2));
  };
  const press = label => act(async () => tree.root.findByProps({ "aria-label": label }).props.onClick());
  try {
    await act(async () => { tree = create(render("monthly")); });
    check(rows, 300);
    await act(async () => tree.update(render("yearly")));
    check([rows[0]], 100);
    await press("Report year, 2026, change");
    await press("2025");
    check([rows[1]], 200);
    const text = JSON.stringify(tree.toJSON());
    expect(text).toContain("Dec 31, 2025");
    expect(text).toContain(", expenses INR 2.00");
    expect(text).not.toContain(", expenses INR 1.00");
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});
