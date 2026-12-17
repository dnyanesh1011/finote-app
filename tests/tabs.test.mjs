import React, { act, createContext, createElement as h } from "react";
import { create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import Layout from "../app/(tabs)/_layout";
import CustomTabs from "../components/custom-tabs";

const Context = createContext({});
const nav = { navigate: vi.fn(), emit: vi.fn(() => ({})) };
const routes = ["index","statistics","wallet","more"].map(name => ({ name, key: name }));
vi.mock("@/context/auth-context", () => ({ useAuth: () => ({ user: { uid: "demo" } }) }));
vi.mock("@/context/preferences", () => ({ usePreferences: () => ({ scheme: "dark" }) }));
vi.mock("expo-router", () => {
  function Tabs({ tabBar }) {
    return h(Context.Consumer, {}, insets => tabBar({ insets, navigation: nav, state: { routes, index: 0 },
      descriptors: Object.fromEntries(routes.map(r => [r.key, { options: { title: r.name } }])) }));
  }
  Tabs.Screen = function Screen() { return null; };
  return { Tabs };
});
vi.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => React.useContext(Context) }));
vi.mock("react-native", () => ({ StyleSheet: { create: s => s }, Platform: { OS: "android" },
  Text: "Text", View: "View", Pressable: "Press" }));
vi.mock("expo-blur", () => ({ BlurView: "Blur" }));
vi.mock("react-native-reanimated", () => ({ default: { View: "View" } }));
vi.mock("phosphor-react-native", () => ({ House: "i", ChartBar: "i", Wallet: "i", SquaresFour: "i" }));
vi.mock("@/utils/styling", () => ({ scale: n => n, verticalScale: n => n }));
vi.mock("@/components/ui/theme", () => ({ useColors: () => ({}) }));
vi.mock("@/components/ui/motion", () => ({ useMotionPolicy: () => ({}), useSelection: () => vi.fn(), tabEnter: {} }));

it("renders the actual hook-using tab bar from a context consumer and honors navigation events", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("React", React);
  let tree;
  try {
    await act(async () => { tree = create(h(Context.Provider, { value: { bottom: 44 } }, h(Layout))); });
    expect(tree.root.findByType(CustomTabs)).toBeTruthy();
    const bar = tree.root.findByType(CustomTabs).findAllByType("View");
    expect(bar[0].props.style.paddingBottom).toBe(44);
    expect(bar[1].props.style.position).not.toBe("absolute");
    expect(bar[1].props.style.flexShrink).toBe(0);
    const tabs = tree.root.findAllByType("Press");
    expect(tabs).toHaveLength(4);
    expect(tabs[0].props.accessibilityState.selected).toBe(true);
    tabs[0].props.onPress();
    nav.emit.mockReturnValueOnce({ defaultPrevented: true });
    tabs[1].props.onPress();
    expect(nav.navigate).not.toHaveBeenCalled();
    tabs[2].props.onPress();
    expect(nav.navigate).toHaveBeenCalledWith("wallet", undefined);
    tabs[3].props.onLongPress();
    expect(nav.emit).toHaveBeenLastCalledWith({ type: "tabLongPress", target: "more" });
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});
