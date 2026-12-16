import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { afterEach, beforeEach, it, expect, vi } from "vitest";
import { AccountVisibility, PreferencesProvider, decodePreferences, defaults,
  usePreferences, useVisibility } from "../context/preferences";
import { useQuote, useSearch } from "../hooks/use-utilities";

vi.mock("react-native", () => ({ useColorScheme: () => "light" }));
let tree, prefs, amounts;
beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); });
afterEach(() => {
  act(() => tree?.unmount());
  tree = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const mount = node => act(async () => { if (tree) tree.update(node); else tree = create(node); });
function Probe() {
  prefs = usePreferences();
  amounts = useVisibility();
  return h("View", { scheme: prefs.scheme, hidden: amounts.hidden });
}
function account(storage, uid) {
  return h(PreferencesProvider, { storage }, h(AccountVisibility, { storage, uid }, h(Probe)));
}

it("hydrates before paint and whitelists only known preferences", async () => {
  let resolve;
  const storage = { getItem: vi.fn(() => new Promise(done => { resolve = done; })) };
  await mount(account(storage, "alice"));
  expect(tree.toJSON()).toBeNull();
  await act(async () => resolve('{"theme":"dark","token":"unknown"}'));
  expect(tree.toJSON().props).toEqual({ scheme: "dark", hidden: true });
  expect(prefs.token).toBeUndefined();
  for (const input of [null, "{", '{"theme":"purple","locale":"xx","haptics":0}']) {
    expect(decodePreferences(input)).toEqual(defaults);
  }
});

it("persists appearance across accounts and isolates hidden state across switch, logout and restart", async () => {
  const map = new Map();
  const storage = { getItem: async key => map.get(key) ?? null, setItem: async (key, value) => map.set(key, value) };
  await mount(account(storage, "alice"));
  expect(prefs.scheme).toBe("light");
  await act(async () => {
    prefs.update({ theme: "dark", haptics: false });
    prefs.update({ locale: "en-IN", reduceMotion: true });
    amounts.setHidden(true);
  });
  await mount(account(storage, "bob"));
  expect(amounts.hidden).toBe(false);
  expect(prefs.scheme).toBe("dark");
  await mount(account(storage, undefined));
  expect(amounts.hidden).toBe(true);
  act(() => tree.unmount());
  tree = undefined;
  await mount(account(storage, "alice"));
  expect(amounts.hidden).toBe(true);
  expect(prefs).toMatchObject({ theme: "dark", locale: "en-IN", haptics: false, reduceMotion: true });
  await act(async () => prefs.update({ theme: "system" }));
  expect(prefs.scheme).toBe("light");
  expect(map.size).toBe(2);
});

it("fails closed for corrupt visibility and reports storage failure", async () => {
  const storage = { getItem: async () => "invalid", setItem: async () => { throw new Error(); } };
  await mount(account(storage, "a"));
  expect(amounts.hidden).toBe(true);
  await act(async () => prefs.update({ theme: "dark" }));
  expect(prefs.failed).toBe(true);
});

it("rejects old search pages and debounces locally without extra reads", async () => {
  vi.useFakeTimers();
  const responses = {};
  const get = vi.fn(uid => new Promise(done => { responses[uid] = done; }));
  let result;
  function Search({ uid, text }) {
    result = useSearch(uid, text, new Map(), get);
    return null;
  }
  await mount(h(Search, { uid: "a", text: "" }));
  await mount(h(Search, { uid: "b", text: "" }));
  await act(async () => responses.b({ items: [{ uid: "b", id: "b", description: "tea" }] }));
  await act(async () => responses.a({ items: [{ uid: "a", id: "a" }] }));
  expect(result.items[0].id).toBe("b");
  await mount(h(Search, { uid: "b", text: "coffee" }));
  expect(result.loading).toBe(true);
  act(() => vi.advanceTimersByTime(220));
  expect(result.items).toEqual([]);
  expect(get).toHaveBeenCalledTimes(2);
});

it("ignores late rate responses and exposes load, error and retry states", async () => {
  const responses = {};
  const load = vi.fn(code => new Promise((resolve, reject) => { responses[code] = { resolve, reject }; }));
  let result;
  function Rates({ code }) { result = useQuote(code, load); return null; }
  await mount(h(Rates, { code: "USD" }));
  expect(result.loading).toBe(true);
  await mount(h(Rates, { code: "INR" }));
  expect(load.mock.calls[0][1].aborted).toBe(true);
  await act(async () => responses.USD.resolve({ updated: 1 }));
  expect(result.quote).toBeUndefined();
  await act(async () => responses.INR.reject(new Error()));
  expect(result.loading).toBe(false);
  expect(result.quote).toBeUndefined();
  act(() => result.retry());
  await act(async () => responses.INR.resolve({ updated: 2 }));
  expect(result.quote.updated).toBe(2);
});
