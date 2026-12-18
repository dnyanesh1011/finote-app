import { WalletProvider } from "../context/wallet-feed";
import React, { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { AuthProvider } from "../context/auth-context";
import Layout from "../app/(tabs)/_layout";
import Home from "../app/(tabs)/index";
import { fixtures } from "../dev/dashboard-fixtures";

const state = vi.hoisted(() => ({
  auth: {}, signIn: vi.fn(), stop: vi.fn(), subscriptions: [], push: vi.fn(), renders: 0,
}));
vi.mock("@/config/firebase", () => ({ auth: state.auth, firestore: {} }));
vi.mock("firebase/auth", () => ({
  onAuthStateChanged: state.signIn.mockImplementation((_, callback) => {
    state.change = callback;
    return state.stop;
  }),
}));
vi.mock("@/services/user-profile", () => ({ ensureUserProfile: async (_, user) => user }));
vi.mock("firebase/firestore", () => ({
  collection: (_, name) => name, query: (name, ...filters) => ({ name, filters }),
  where: (...args) => args, limit: n => n, orderBy: (...args) => args,
  onSnapshot(query, options, next, error) {
    const stop = vi.fn();
    state.subscriptions.push({ query, next, error, stop });
    return stop;
  },
}));
vi.mock("expo-router", () => {
  const router = { push: state.push, navigate: state.push, replace: vi.fn() };
  const Tabs = () => h(Home);
  Tabs.Screen = function TabScreen() { return null; };
  return { Tabs, router, useRouter: () => router };
});
vi.mock("@/components/custom-tabs", () => ({ default: () => null }));
vi.mock("expo-status-bar", () => ({ StatusBar: () => null }));
vi.mock("react-native", () => ({
  View: "View", Pressable: "Pressable", Text: "Text", StyleSheet: {},
  useWindowDimensions: () => ({ width: 320, fontScale: 2 }), useColorScheme: () => "dark",
}));
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "SafeArea" }));
vi.mock("@/utils/styling", () => ({ verticalScale: n => n }));
vi.mock("@/constants/data", () => ({ expenseCategories: {} }));
vi.mock("expo-font", () => ({ useFonts: () => [false] }));
vi.mock("@expo-google-fonts/inter/400Regular", () => ({ Inter_400Regular: 1 }));
vi.mock("@expo-google-fonts/inter/600SemiBold", () => ({ Inter_600SemiBold: 2 }));
vi.mock("react-native-reanimated", () => ({ default: { View: "Animated" } }));
vi.mock("@/components/ui/motion", () => ({
  enter: null, reflow: null, useMotionPolicy: () => ({ reduced: false }), useSelection: () => vi.fn(), usePressFeedback: () => ({ tick: vi.fn() }),
}));
vi.mock("phosphor-react-native", () => ({
  Eye: "Eye", EyeSlash: "EyeSlash", Moon: "Moon", Sun: "Sun", MagnifyingGlass: "Search",
  ArrowDownLeft: "Income", ArrowUpRight: function Expense() { state.renders++; return null; },
}));
vi.mock("@shopify/flash-list", () => ({
  FlashList: ({ data, renderItem, ListHeaderComponent, ListEmptyComponent, keyExtractor }) =>
    h("List", {}, ListHeaderComponent, data.length ? data.map(item =>
      h(React.Fragment, { key: keyExtractor(item) }, renderItem({ item }))) : ListEmptyComponent),
}));

it("shares auth, isolates retries, skips unchanged rows and disposes account listeners", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("React", React);
  let tree;
  const sign = uid => act(async () => {
    state.auth.currentUser = uid ? { uid, displayName: uid } : null;
    state.change(state.auth.currentUser);
  });
  const press = label => act(() => tree.root.findAllByType("Pressable")
    .find(node => node.props.accessibilityLabel === label).props.onPress());
  const text = () => JSON.stringify(tree.toJSON());
  const snapshot = items => ({ docs: items.map(item => ({ id: item.id, data: () => ({ ...item }) })) });
  try {
    await act(async () => { tree = create(h(AuthProvider, {}, h(WalletProvider, {}, h(Layout)))); });
    expect(state.subscriptions).toHaveLength(0);
    await sign("Alice");
    expect(state.signIn).toHaveBeenCalledTimes(1);
    expect(state.subscriptions).toHaveLength(2);
    const [activity, wallets] = state.subscriptions;
    expect(activity.query.filters).toEqual([["uid", "==", "Alice"], ["date", "desc"], 30]);
    expect(text()).toContain("Loading balance");
    expect(text()).not.toContain("0.00");
    expect(text()).not.toContain("Balance unavailable");
    act(()=>{for(const sub of [wallets,activity]) sub.next({...snapshot([]),metadata:{fromCache:true}});});
    expect(text()).not.toContain("Create a wallet to start");
    expect(text()).not.toContain("No transactions yet");
    expect(text()).toContain("out of date");
    for (const entries of [[], [{ id: "old", amount: 42 }], [{ id: "broken", moneyVersion: 2, currencyOrigin: "created-v1", currencyCode: "INR" }]]) {
      act(() => wallets.next(snapshot(entries)));
      expect(text()).toContain("Balance unavailable");
      expect(text()).not.toContain("0.00");
      expect(text()).not.toContain("42.00");
    }
    press("Review wallets");
    expect(state.push).toHaveBeenCalledWith("/(tabs)/wallet");
    state.push.mockClear();
    act(() => wallets.next(snapshot([{ id: "legacy", amount: 475 }, { id: "new", moneyVersion: 2, currencyOrigin: "created-v1",
      currencyCode: "INR", amountMinorUnits: 0, totalIncomeMinorUnits: 0, totalExpensesMinorUnits: 0 }])));
    expect(text()).toContain("Partial totals only");
    expect(text()).toContain("Confirmed balance");
    expect(text()).toContain("INR 0.00");
    expect(text()).not.toContain("475.00");
    const items = fixtures(3);
    act(() => activity.next(snapshot(items)));
    act(() => wallets.next(snapshot([{ id: "wallet", moneyVersion: 2, currencyOrigin: "created-v1", currencyCode: "USD",
      amountMinorUnits: 1234, totalIncomeMinorUnits: 1234, totalExpensesMinorUnits: 0 }])));
    expect(text()).toContain("USD 12.34");
    expect(text()).not.toContain("Balance unavailable");
    const before = state.renders;
    press("Hide balances");
    expect(text()).not.toContain("USD 12.34");
    press("Show balances");
    expect(text()).toContain("USD 12.34");
    items[1].description = "Updated";
    act(() => activity.next(snapshot(items)));
    expect(state.renders - before).toBe(1);
    press("Expense, Updated, expense, −INR 123.45");
    expect(state.push).toHaveBeenCalledWith(expect.objectContaining({
      pathname: "/(modals)/transaction-modal",
      params: expect.objectContaining({ id: "fixture-1", type: "expense", amount: "123.45" }),
    }));
    state.push.mockClear();
    expect(text()).not.toContain("Use light theme");
    press("Add income");
    press("Add expense");
    expect(text()).not.toContain("Search transactions");
    expect(state.push.mock.calls.map(call => call[0])).toEqual([
      { pathname: "/(modals)/transaction-modal", params: { type: "income" } },
      { pathname: "/(modals)/transaction-modal", params: { type: "expense" } },
    ]);
    expect(state.subscriptions).toHaveLength(2);
    act(() => activity.error({ code: "unavailable", message: "offline" }));
    expect(text()).toContain("Could not load activity");
    expect(text()).not.toContain("No transactions yet");
    press("Try again");
    expect(activity.stop).toHaveBeenCalledOnce();
    expect(wallets.stop).not.toHaveBeenCalled();
    expect(state.subscriptions).toHaveLength(3);
    act(() => state.subscriptions[2].next(snapshot([])));
    expect(text()).toContain("No transactions yet");
    await sign("Bob");
    expect(text()).not.toContain("USD 12.34");
    expect(wallets.stop).toHaveBeenCalledOnce();
    expect(state.subscriptions).toHaveLength(5);
    act(() => activity.next(snapshot(items)));
    expect(text()).not.toContain("Updated");
    await sign(null);
    expect(tree.toJSON()).toBeNull();
    for (const subscription of state.subscriptions) expect(subscription.stop).toHaveBeenCalledOnce();
  } finally {
    act(() => tree?.unmount());
    vi.unstubAllGlobals();
  }
  expect(state.stop).toHaveBeenCalledOnce();
});

vi.mock("expo-linear-gradient",()=>({LinearGradient:()=>null}));

vi.mock("@react-navigation/native",()=>({useIsFocused:()=>true}));
