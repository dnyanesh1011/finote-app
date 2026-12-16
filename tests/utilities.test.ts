import { expect, it } from "vitest";
import { csvCell, dateRange, loan, parseMinor, searchLoaded, split, transactionCsv } from "../utils/utilities";
import { amountText } from "../components/ui/amount";
import { fixtures } from "../dev/dashboard-fixtures";

it("rounds EMI and total from the fixed-rate schedule independently", () => {
  expect(loan("100000", "12", "12")).toEqual({ emi: 888488, total: 10661855, interest: 661855 });
  expect(loan("100", "0", "3")).toEqual({ emi: 3333, total: 10000, interest: 0 });
});
it("rejects invalid principal, interest and term", () => {
  for (const text of ["0", "-5", "1.001", "1e9", "Infinity", "90071992547409.92"]) {
    expect(() => parseMinor(text)).toThrow();
  }
  for (const rate of ["", "-1", "Infinity", "1e3"]) expect(() => loan("100", rate, "12")).toThrow();
  for (const n of ["0", "3.5", "1e2", "1201"]) expect(() => loan("100", "8", n)).toThrow();
});

it("allocates the first remainder shares deterministically without floating-point rounding", () => {
  expect(split("10,00", "3").shares).toEqual([334, 333, 333]);
  expect(split("0.02", "4").shares).toEqual([1, 1, 0, 0]);
  for (const n of ["1", "2.5", "0", "1001"]) expect(() => split("100", n)).toThrow();
  for (const n of [2, 3, 7, 999, 1000]) {
    const { shares } = split("90071992547409.91", String(n));
    expect(shares.reduce((sum, value) => sum + value, 0)).toBe(Number.MAX_SAFE_INTEGER);
    expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
  }
});

it("applies regional grouping without changing currency or cents", () => {
  const amount = { currency: "USD", minor: 12345678 };
  expect(amountText(amount, "en-IN")).toBe("USD 1,23,456.78");
  expect(amountText(amount, "en-US")).toBe("USD 123,456.78");
});

it("matches wallet names, notes and currencies only for the signed-in owner", () => {
  const t = fixtures(1)[0];
  const names = new Map([["wallet", "Everyday"]]);
  for (const query of ["EVERYday", "example", "inr", "Income"]) {
    expect(searchLoaded([t, { ...t, uid: "b" }], "demo", query, names)).toEqual([t]);
  }
  expect(searchLoaded([t], "", "", names)).toEqual([]);
});

it("quotes multiline text and neutralizes spreadsheet formula prefixes", () => {
  expect(csvCell('a,"b"\nline')).toBe('"a,""b""\nline"');
  for (const formula of ["=1+1", "  +sum(a1)", "-1", "@sum", "\tHi", "\r=2", "＝5"]) {
    expect(csvCell(formula)).toBe('"' + "'" + formula + '"');
  }
});

it("exports exact values, explicit UTC boundaries and no receipt or owner fields", () => {
  const rows = fixtures(2);
  const range = dateRange("2026-12-16", "2026-12-16");
  rows[0].amountMinorUnits = Number.MAX_SAFE_INTEGER;
  rows[0].image = "https://example.invalid/private";
  rows[1].currencyCode = undefined;
  rows[1].moneyVersion = 1;
  rows[1].amount = 10;
  const csv = transactionCsv("demo", rows, range);
  expect(csv).toContain('"INR","v2","2","9007199254740991","90071992547409.91"');
  expect(csv).toContain('"","unconfirmed","1","1000","10.00"');
  expect(csv).not.toContain("private");
  expect(csv).not.toContain("demo");
  expect(() => transactionCsv("b", rows, range)).toThrow();
  expect(() => transactionCsv("demo", [...rows, rows[0]], range)).toThrow();
  expect(() => transactionCsv("demo", [{ ...rows[0], date: range.end }], range)).toThrow();
  expect(() => dateRange("2026-02-29", "2026-03-01")).toThrow();
});
