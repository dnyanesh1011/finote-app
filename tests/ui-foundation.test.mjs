import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { scopedAmount,walletLabel,amountText } from "../components/ui/amount";
import { glass,material,themes, layoutFor } from "../components/ui/tokens";
import { FinancialCard, TransactionRow } from "../components/ui/finance";
import { Button, Segments } from "../components/ui/controls";

// Exercise the React output and accessibility contract without a device renderer.
vi.mock("react-native", () => {
  const host = ({ children, accessibilityRole, accessibilityState, accessibilityLabel, disabled }) =>
    React.createElement("div", {
      role: accessibilityRole, "aria-label": accessibilityLabel,
      "aria-checked": accessibilityState?.checked, "aria-busy": accessibilityState?.busy,
      "aria-disabled": disabled,
    }, children);
  return { Text: host, View: host, Pressable: host, ActivityIndicator: host,
    useWindowDimensions: () => ({ width: 320, fontScale: 1.5 }) };
});
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "div" }));
vi.mock("expo-font", () => ({ useFonts: () => [false] }));
vi.mock("@expo-google-fonts/inter/400Regular", () => ({ Inter_400Regular: 1 }));
vi.mock("@expo-google-fonts/inter/600SemiBold", () => ({ Inter_600SemiBold: 2 }));
vi.mock("react-native-reanimated", () => ({ default: { View: "div" } }));
vi.mock("../components/ui/motion", () => ({ enter: undefined, useMotionPolicy: () => ({ reduced: false }), useSelection: () => vi.fn(), usePressFeedback: () => ({}) }));

const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
    const x = parseInt(pair, 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe("presentation foundation", () => {
  it.each(Object.keys(themes))("maintains readable text contrast in %s", mode => {
    const c = themes[mode];
    function check(a, b) {
      const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
      expect((high + 0.05) / (low + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
    for (const bg of [c.canvas, c.surface, c.raised,material(c).content,material(c).dock,...material(c).financial]) {
      for (const fg of [c.ink, c.muted, c.accent, c.income, c.expense]) check(fg, bg);
    }
    check(c.action, c.onAction);
    check(c.accent, material(c).selected);
  });

  it("stacks for large text and caps wide layouts", () => {
    expect(layoutFor(320, 1).stacked).toBe(true);
    expect(layoutFor(420, 1.5).stacked).toBe(true);
    expect(layoutFor(420, 1).stacked).toBe(false);
    expect(layoutFor(1200, 1).contentWidth).toBe(720);
  });

  it("preserves safe-integer cents and rejects unknown or invalid inputs", () => {
    expect(amountText({ minor: Number.MAX_SAFE_INTEGER, currency: "USD" })).toBe("USD 90,071,992,547,409.91");
    expect(amountText({ minor: 1, currency: "" })).toBe("Amount unavailable");
    expect(amountText({ minor: 1.1, currency: "INR" })).toBe("Amount unavailable");
  });

  it("renders grouped rupees and exact cents in a financial card", () => {
    expect(render(FinancialCard, { title: "Total", minor: 12345678, currency: "INR" }))
      .toContain("INR 1,23,456.78");
  });

  it("announces expense direction without relying on color", () => {
    expect(render(TransactionRow, { title: "Tea", detail: "Today", direction: "expense",
      minor: 5, currency: "USD" })).toContain('aria-label="Tea, Today, expense, −USD 0.05"');
  });

  it("disables a busy action and preserves its label", () => {
    const html = render(Button, { label: "Save", loading: true });
    expect(html).toContain('aria-label="Save"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('aria-busy="true"');
  });

  it("exposes exactly one checked segment", () => {
    const html = render(Segments, { options: ["Day", "Week"], value: "Day" });
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(html).toContain('aria-checked="true">');
  });
});

vi.mock("expo-linear-gradient",()=>({LinearGradient:()=>null}));

it.each(Object.values(themes))("separates quiet content, finance, controls and overlay",c=>{
  const roles=["panel","financial","control","floating"].map(role=>glass(c,role));
  expect(new Set([c.canvas,...roles.map(role=>role.backgroundColor)]).size).toBe(5);
  expect(roles[0].borderWidth).toBe(0);
  expect(roles[0].elevation).toBe(0);
  expect(roles[3].elevation).toBeGreaterThan(0);
});
it("keeps wallet identity and exact digits while avoiding redundant currency",()=>{
  expect(walletLabel("Everyday INR","INR")).toBe("Everyday INR");
  expect(walletLabel("Everyday INR","INR","INR 20,001.25")).toBe("Everyday INR / 20,001.25");
  expect(walletLabel("Everyday INR","USD")).toBe("Everyday INR / USD");
  expect(scopedAmount("+INR 0.29","INR")).toBe("+\u20b90.29");
  expect(scopedAmount("USD 0.29","USD")).toBe("USD 0.29");
  expect(scopedAmount("Hidden","INR")).toBe("Hidden");
});
