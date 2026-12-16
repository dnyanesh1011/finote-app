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
  const sign = minor < 0 || direction === "expense" ? "−" : direction === "income" ? "+" : "";
  return sign + currency + " " + whole + "." + digits.slice(-2);
}
