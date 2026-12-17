import { Button } from "../components/ui/controls";
import { act, createElement as h } from "react";
import { create } from "react-test-renderer";
import { it, expect, vi } from "vitest";
import { AccountVisibility, PreferencesProvider, usePreferences } from "../context/preferences";
import { Picker } from "../components/ledger";
import { Settings, More } from "../components/account";
import { Exchange, Search } from "../components/discovery";
import { ThemeProvider, useColors } from "../components/ui/theme";
import { TransactionRow } from "../components/ui/finance";
import { themes } from "../components/ui/tokens";

const native = vi.hoisted(() => ({ dismiss: vi.fn(), focus: vi.fn() }));
vi.mock("react-native", () => ({
  Keyboard: { dismiss: native.dismiss }, AccessibilityInfo: { setAccessibilityFocus: native.focus },
  findNodeHandle: v => v?.tag, Platform: { OS: "android" }, KeyboardAvoidingView: "Avoid", Modal: "Modal",
  Text: "Text", TextInput: "Input", Pressable: "Pressable", View: "View", ScrollView: "Scroll", Switch: "Switch",
  StyleSheet: {}, useColorScheme: () => "dark", useWindowDimensions: () => ({ width: 320, fontScale: 2 }),
}));
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "Safe" }));
vi.mock("expo-image", () => ({ Image: "Image" }));
vi.mock("expo-constants", () => ({ default: { expoConfig: { version: "1.0.0" } } }));
vi.mock("expo-font", () => ({ useFonts: () => [false] }));
vi.mock("@expo-google-fonts/inter/400Regular", () => ({ Inter_400Regular: 1 }));
vi.mock("@expo-google-fonts/inter/600SemiBold", () => ({ Inter_600SemiBold: 2 }));
vi.mock("react-native-reanimated", () => ({ default: { View: "Animated" } }));
vi.mock("../components/ui/motion", () => ({
  enter: undefined, reflow: undefined, useMotionPolicy: () => ({ reduced: false }), useSelection: () => vi.fn(), usePressFeedback: () => ({ tick: vi.fn() }),
}));
vi.mock("../components/dashboard", () => ({ Row: () => null }));
vi.mock("@shopify/flash-list", () => ({ FlashList: ({ ListHeaderComponent }) => ListHeaderComponent }));
vi.mock("@/utils/styling", () => ({ verticalScale: n => n }));
vi.mock("phosphor-react-native", () => ({
  ArrowLeft: "i", ArrowUpRight: "i", CaretRight: "i", ChartBar: "i", FileArrowDown: "i",
  GearSix: "i", MagnifyingGlass: "i", Percent: "i", UsersThree: "i", Wallet: "i",
}));

function Display() {
  return h("Display", { canvas: useColors().canvas },
    h(Settings, { back: vi.fn() }),
    h(More, { user: { name: "Test", email: "test@example.invalid" }, go: vi.fn() }),
    h(TransactionRow, { minor: 500, currency: "USD", direction: "expense", title: "Coffee", detail: "Today" }));
}
function App() {
  return h(ThemeProvider, { scheme: usePreferences().scheme }, h(Display));
}

it("propagates appearance and masks financial content in visible and accessibility text", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const storage = { getItem: async () => null, setItem: vi.fn(async () => {}) };
  let tree;
  try {
    await act(async () => {
      tree = create(h(PreferencesProvider, { storage },
        h(AccountVisibility, { storage, uid: "demo" }, h(App))));
    });
    const text = () => JSON.stringify(tree.toJSON());
    expect(text()).toContain("Open profile, Test");
    expect(text()).toContain("Export transactions");
    expect(text()).toContain("USD 5.00");
    const segments = tree.root.findAllByType("Pressable").filter(n => n.props.accessibilityRole === "radio");
    await act(async () => segments[1].props.onPress());
    expect(tree.root.findByType("Display").props.canvas).toBe(themes.light.canvas);
    const privacy = tree.root.findAllByType("Switch").find(n => n.props.accessibilityLabel === "Hide financial amounts");
    await act(async () => privacy.props.onValueChange(true));
    expect(text()).not.toContain("USD 5.00");
    expect(text()).toContain("Coffee, Today, expense, Hidden");
  } finally {
    act(() => tree?.unmount());
    vi.unstubAllGlobals();
  }
});

it("labels search, marks stale exchange timestamps and presents retry on failure", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const quote = async () => ({ received: Date.now(), updated: Date.UTC(2020, 0, 1),
    rates: [{ code: "INR", value: 80 }] });
  const rates = load => h(Exchange, { back: vi.fn(), load, sources: ["USD"] });
  let tree;
  try {
    await act(async () => {
      tree = create(h(Search, { uid: "a", wallets: [], back: vi.fn(), get: async () => ({ items: [] }) }));
    });
    expect(tree.root.findByType("Input").props.accessibilityLabel).toBe("Find transactions");
    await act(async () => tree.update(rates(quote)));
    expect(JSON.stringify(tree.toJSON())).toContain("Stale rate");
    expect(JSON.stringify(tree.toJSON())).toContain("2020-01-01T00:00:00.000Z");
    await act(async () => tree.update(rates(async () => { throw new Error("private request"); })));
    expect(JSON.stringify(tree.toJSON())).toContain("Try again");
    expect(JSON.stringify(tree.toJSON())).not.toContain("private request");
  } finally {
    act(() => tree?.unmount());
    vi.unstubAllGlobals();
  }
});

it("dismisses the keyboard and returns accessibility focus to the picker after Android Back", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", callback => { callback(); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  let tree;
  try {
    await act(async () => {
      tree = create(h(Picker, { label: "Currency", value: "USD", options: [{ id: "USD", name: "USD" }],
        onChange: vi.fn() }), { createNodeMock: () => ({ tag: 47 }) });
    });
    await act(async () => tree.root.findByType("Pressable").props.onPress());
    expect(native.dismiss).toHaveBeenCalledOnce();
    await act(async () => tree.root.findByType("Modal").props.onRequestClose());
    expect(native.focus).toHaveBeenCalledWith(47);
    expect(tree.root.findAllByType("Modal")).toHaveLength(0);
  } finally {
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});
it("blocks rapid identical actions but allows an immediate reversal", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const onPress = vi.fn();
  const button = label => h(Button, { label, onPress });
  let tree;
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  try {
    await act(async () => { tree = create(button("Hide")); });
    const press = () => tree.root.findByType("Pressable").props.onPress();
    press();
    press();
    expect(onPress).toHaveBeenCalledOnce();
    await act(async () => tree.update(button("Show")));
    press();
    expect(onPress).toHaveBeenCalledTimes(2);
    now.mockReturnValue(1500);
    press();
    expect(onPress).toHaveBeenCalledTimes(3);
  } finally {
    now.mockRestore();
    await act(async () => tree?.unmount());
    vi.unstubAllGlobals();
  }
});