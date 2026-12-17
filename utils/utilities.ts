import { trustedMoney, SUPPORTED_CURRENCY_CODES, readMoneyMinorUnits } from "./money";
import type { Activity } from "./dashboard";
import { utcDateKey } from "./reporting-date";

// Parse decimal digits directly to keep the last cent even at the safe integer limit.
export function parseMinor(text: string) {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) throw new Error("Enter a positive amount with up to two decimal places.");
  const minor = Number(match[1] + (match[2] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(minor) || minor <= 0) throw new Error("Amount is outside the supported range.");
  return minor;
}

export function loan(principalText: string, rateText: string, duration: string) {
  const principal = parseMinor(principalText);
  const apr = Number(rateText.replace(",", "."));
  const months = Number(duration);
  if (!/^\d+(?:[.,]\d{1,6})?$/.test(rateText.trim()) || !Number.isFinite(apr))
    throw new Error("Enter a nonnegative annual rate.");
  if (!/^\d+$/.test(duration.trim()) || months < 1 || months > 1200)
    throw new Error("Use 1 to 1,200 whole months.");
  const r = apr / 1200;
  const payment = r === 0 ? principal / months : principal * r / -Math.expm1(-months * Math.log1p(r));
  const total = Math.max(principal, Math.round(payment * months));
  if (!Number.isSafeInteger(total) || total > 1e14) throw new Error("Estimate exceeds the supported range.");
  return { emi: Math.round(payment), total, interest: total - principal };
}

export function split(text: string, participants: string) {
  const minor = parseMinor(text);
  const n = Number(participants);
  if (!/^\d+$/.test(participants.trim()) || n < 2 || n > 1000)
    throw new Error("Use 2 to 1,000 whole participants.");
  const remainder = minor % n;
  const each = (minor - remainder) / n;
  const shares = Array.from({ length: n }, (_, i) => each + Number(i < remainder));
  if (shares.reduce((total, share) => total + share, 0) !== minor) throw new Error("Could not allocate shares.");
  return { shares, remainder, each, minor };
}

export function dateRange(from: string, through: string) {
  function parse(value: string) {
    const day = new Date(value + "T00:00:00Z");
    if (!Number.isFinite(day.getTime()) || utcDateKey(day) !== value || day.getUTCFullYear() < 1)
      throw new Error("Use valid dates in YYYY-MM-DD format.");
    return day;
  }
  const start = parse(from);
  const last = parse(through);
  if (last < start || last.getUTCFullYear() >= 9999) throw new Error("Check the date range.");
  return { start, end: new Date(last.getTime() + 86400000) };
}

export function searchLoaded(items: Activity[], uid: string, text: string, names: Map<string, string>) {
  const term = text.trim().toLowerCase();
  return items.filter(item => uid && item.uid === uid && [item.category, item.type, item.description,
    item.currencyCode, names.get(item.walletId)].some(value => typeof value === "string" &&
      value.toLowerCase().includes(term)));
}

export function csvCell(value: string) {
  const safe = /^[\s\u0000-\u001f]*[=+@\-＝＋＠－]|^[\r\n\t]/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function transactionCsv(uid: string, records: Activity[], range: ReturnType<typeof dateRange>) {
  const lines = ["transaction_id,wallet_id,date_utc,type,category,description,stored_currency,currency_status,money_version,amount_minor,amount_decimal"];
  const seen = new Set<string>();
  for (const t of records) {
    if (!uid || uid !== t.uid || !t.id || seen.has(t.id)) throw new Error("Invalid export scope.");
    seen.add(t.id);
    const date = t.date instanceof Date ? t.date : typeof t.date === "string" ? new Date(t.date) : t.date.toDate();
    if (date < range.start || date >= range.end || ![1, 2].includes(t.moneyVersion ?? 1))
      throw new Error("Invalid export record.");
    const minor = readMoneyMinorUnits(t);
    if (minor <= 0) throw new Error("Invalid export amount.");
    const digits = String(minor).padStart(3, "0");
    const code = t.currencyCode ?? "";
    const status = trustedMoney(t) && SUPPORTED_CURRENCY_CODES.includes(code) ? "v2" : "unconfirmed";
    lines.push([t.id, t.walletId, date.toISOString(), t.type, t.category ?? "", t.description ?? "",
      code, status, String(t.moneyVersion ?? "legacy"), String(minor),
      digits.slice(0, -2) + "." + digits.slice(-2)].map(csvCell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
