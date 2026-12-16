import React, { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Statistics } from "../components/statistics";
import { Wallets } from "../components/wallets";
import { ledgerFixtures, instant } from "../dev/ledger-fixtures";

vi.mock("react-native", () => {
  function Host({ children, accessibilityRole, accessibilityLabel }) {
    return h("div", { role: accessibilityRole, "aria-label": accessibilityLabel }, children);
  }
  return { View: Host, Text: Host, Pressable: Host, StyleSheet: {}, useColorScheme: () => "dark",
    useWindowDimensions: () => ({ width: 320, fontScale: 2 }) };
});
vi.mock("@shopify/flash-list", () => ({
  FlashList: ({ data, ListHeaderComponent, ListEmptyComponent, renderItem, keyExtractor }) =>
    h("div", {}, ListHeaderComponent, data.length ? data.slice(0, 10).map(item =>
      h(React.Fragment, { key: keyExtractor(item) }, renderItem({ item }))) : ListEmptyComponent),
}));
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "div" }));
vi.mock("expo-status-bar", () => ({ StatusBar: () => null }));
vi.mock("expo-image", () => ({ Image: "img" }));
vi.mock("expo-font", () => ({ useFonts: () => [false] }));
vi.mock("@expo-google-fonts/inter/400Regular", () => ({ Inter_400Regular: 1 }));
vi.mock("@expo-google-fonts/inter/600SemiBold", () => ({ Inter_600SemiBold: 2 }));
vi.mock("@/utils/styling", () => ({ verticalScale: n => n }));
vi.mock("@/constants/data", () => ({ expenseCategories: {} }));
vi.mock("@/components/ui/motion", () => ({
  enter: undefined, reflow: undefined, usePressFeedback: () => ({}),
}));
vi.mock("react-native-reanimated", () => ({ default: { View: ({ children }) => h("div", {}, children) } }));
vi.mock("phosphor-react-native", () => ({
  Eye: "i", EyeSlash: "i", Moon: "i", Sun: "i", ArrowDownLeft: "i", ArrowUpRight: "i",
  CaretRight: "i", Wallet: "i",
}));

const feed = { loading: false, error: null, retry: vi.fn() };
it.each([0, 10, 100, 1000])("renders accessible wallet and chart headers for %i rows", count => {
  const { wallets, data } = ledgerFixtures(count);
  const props = { wallets: { ...feed, data: wallets }, transactions: { ...feed, data },
    history: { ...feed, data }, period: "weekly", now: instant };
  const start = performance.now();
  const overview = renderToStaticMarkup(h(Wallets, props));
  const stats = renderToStaticMarkup(h(Statistics, props));
  console.info("Mock wallet + statistics render", count, (performance.now() - start).toFixed(2), "ms");
  expect(overview).toContain("Hide balances");
  expect(overview).toContain("Currency unconfirmed");
  expect(overview).toContain("view history");
  expect(stats).toContain("UTC");
  if (count) {
    expect(stats).toContain("Spending by category");
    expect(stats).toMatch(/aria-label="[^"]+income INR [^"]+, expenses INR /);
    expect(stats).toContain("Net cash flow");
  } else expect(stats).toContain("No confirmed activity");
});

it("keeps loading, empty, retry and unconfirmed history states distinct", () => {
  const { wallets, data } = ledgerFixtures(10);
  const props = { wallets: { ...feed, data: wallets }, history: { ...feed, data } };
  const view = extra => renderToStaticMarkup(h(Wallets, { ...props, ...extra }));
  expect(view({ selected: wallets[3] })).toContain("Currency unconfirmed");
  expect(view({ wallets: { ...feed, data: [], loading: true } })).toContain("Loading wallets");
  expect(view({ wallets: { ...feed, data: [], error: "offline" } })).toContain("Try again");
  expect(view({ wallets: { ...feed, data: [] } })).toContain("Your first wallet");
});
