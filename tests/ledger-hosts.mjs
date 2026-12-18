import React, { createElement as h } from "react";
import { vi } from "vitest";
export const motionProbe = { reduced: false, tick: vi.fn() };
vi.mock("react-native", () => {
  function Host({ children, accessibilityRole, accessibilityLabel, accessibilityState, onPress }) {
    return h("div", { onClick: onPress, "aria-selected": accessibilityState?.selected, role: accessibilityRole, "aria-label": accessibilityLabel }, children);
  }
  return { Keyboard: { dismiss: vi.fn() }, Platform: { OS: "android" }, Modal: Host, ScrollView: Host, KeyboardAvoidingView: Host, View: Host, Text: Host, Pressable: Host, StyleSheet: {}, useColorScheme: () => "dark",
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
  enter: 'reveal', reflow: undefined, useMotionPolicy: () => motionProbe, useSelection: () => motionProbe.tick, usePressFeedback: () => ({ tick: vi.fn() }),
}));
vi.mock("react-native-reanimated", () => ({ default: { View: ({ children, entering }) => h("div", { "data-enter": entering }, children) } }));
vi.mock("phosphor-react-native", () => ({
  Eye: "i", EyeSlash: "i", Moon: "i", Sun: "i", ArrowDownLeft: "i", ArrowUpRight: "i",
  CaretRight: "i", Wallet: "i",
}));

vi.mock("react-native-svg", () => {
  const Shape = ({ children }) => h("span", {}, children);
  return { default: Shape, Circle: Shape, G: Shape, Line: Shape, Polyline: props => h("span", { "data-points": props.points }), Rect: props => h("span", { "data-height": props.height }), Text: Shape };
});

vi.mock("expo-linear-gradient",()=>({LinearGradient:()=>null}));
