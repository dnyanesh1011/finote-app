import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { formatCurrency, majorToMinorUnits, parseFinancialInput, readMoneyMinorUnits, readTwoDecimalCurrencyCode,
  SUPPORTED_CURRENCY_CODES } from "../utils/money";

it("round trips deterministic decimal amounts across every supported currency precision", () => {
  const ruleCodes = readFileSync("firestore.rules", "utf8").match(/'[A-Z]{3}'/g)?.map(c => c.slice(1, -1));
  expect(ruleCodes).toEqual(SUPPORTED_CURRENCY_CODES);
  expect(SUPPORTED_CURRENCY_CODES).toHaveLength(20);
  for (const currencyCode of SUPPORTED_CURRENCY_CODES) {
    expect(readTwoDecimalCurrencyCode({ currencyCode })).toBe(currencyCode);
    expect(formatCurrency(0.29, currencyCode)).toContain("0.29");
  }
  for (const currencyCode of [undefined, "JPY", "KWD", "XYZ", "inr"])
    expect(() => readTwoDecimalCurrencyCode({ currencyCode })).toThrow();
  for (let i = 1; i <= 1000; i++) {
    const minor = i * 999983;
    const text = Math.floor(minor / 100) + "," + String(minor % 100).padStart(2, "0");
    expect(majorToMinorUnits(parseFinancialInput(text))).toBe(minor);
  }
  expect(parseFinancialInput(".29")).toBe(0.29);
  expect(parseFinancialInput("70368744177663.99")).toBe(70368744177663.99);
});

it("never strips signs, merges separators, rounds excessive precision or assumes a future version", () => {
  for (const text of ["-1", "1e2", "0", "0.00", "1.234", "1,2.3", "1.2.3", "Infinity", "NaN", "", "1 000",
    "70368744177664", "99999999999999999", "1000000000000.001"])
    expect(() => parseFinancialInput(text)).toThrow();
  expect(() => readMoneyMinorUnits({ amount: 10, moneyVersion: 3 })).toThrow();
});
