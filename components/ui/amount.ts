import { SUPPORTED_CURRENCY_CODES } from "@/utils/money";

export type MoneyProps = {
  minor: number;
  currency: string;
  direction?: "income" | "expense";
};

// Keep cents exact even at the safe-integer boundary. No implicit currency.
export function amountText({ minor, currency, direction }: MoneyProps, locale: "currency" | "en-IN" | "en-US" = "currency") {
  if (!SUPPORTED_CURRENCY_CODES.includes(currency) || !Number.isSafeInteger(minor)
      || (direction && minor < 0)) return "Amount unavailable";
  const digits = Math.abs(minor).toString().padStart(3, "0");
  const whole = Number(digits.slice(0, -2)).toLocaleString(locale !== "currency" ? locale : currency === "INR" ? "en-IN" : "en-US");
  const sign = minor === 0 ? "" : minor < 0 || direction === "expense" ? "−" : direction === "income" ? "+" : "";
  return sign + currency + " " + whole + "." + digits.slice(-2);
}

// Budget for tabular digits and grouping, keeping native wrapping as the final fallback.
export function balanceType(text: string, available: number, fontScale: number) {
  const width = Math.max(1, available);
  const scale = Math.max(1, fontScale);
  const digits = text.slice(text.indexOf(" ") + 1);
  const onTwoLines = text.length * 0.64 * 30 * scale > width;
  const columns = Math.max(1, onTwoLines ? digits.length : text.length);
  const fontSize = Math.max(20, Math.min(36, Math.floor(width / (0.64 * columns * scale))));
  return { fontSize, lineHeight: Math.ceil(fontSize * 1.32), letterSpacing: -0.35 };
}
