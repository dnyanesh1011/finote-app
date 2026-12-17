import { CURRENCY_CONFIG } from "@/config/currency-exchange-api";
import { CurrencyApiResponse, CurrencyType } from "@/types";

const currencyMap = {
  VND: "Vietnamese Dong",
  USD: "United States Dollar",
  EUR: "Euro",
  JPY: "Japanese Yen",
  KRW: "South Korean Won",
  CNY: "Chinese Yuan",
  SGD: "Singapore Dollar",
  THB: "Thai Baht",
  AUD: "Australian Dollar",
  HKD: "Hong Kong Dollar",
  INR: "Indian Rupee",
  IDR: "Indonesian Rupiah",
  MYR: "Malaysian Ringgit",
  PHP: "Philippine Peso",
  RUB: "Russian Ruble",
  SAR: "Saudi Riyal",
  SEK: "Swedish Krona",
};

export const transformCurrencyData = (
  response: CurrencyApiResponse
): CurrencyType[] => {
  const { data } = response;
  return Object.entries(data).map(([key, currency]) => ({
    code: currency.code,
    value: currency.value,
    name: currencyMap[key as keyof typeof currencyMap],
  }));
};

export const rateSources = Object.keys(currencyMap);

export async function fetchQuote(base: string, signal?: AbortSignal) {
  if (typeof __DEV__ !== "undefined" && __DEV__ && process.env.EXPO_PUBLIC_FINOTE_LAN)
    throw new Error("External rates are disabled in local testing.");
  const { API_URL, API_KEY, currencies } = CURRENCY_CONFIG;
  if (!rateSources.includes(base) || !API_KEY || !API_URL?.startsWith("https://") || !currencies)
    throw new Error("Rates are unavailable.");
  try {
    const response = await fetch(API_URL + "apikey=" + encodeURIComponent(API_KEY) +
      "&currencies=" + encodeURIComponent(currencies) + "&base_currency=" + base, { signal });
    if (!response.ok) throw new Error();
    const data = (await response.json()) as CurrencyApiResponse;
    const rates = transformCurrencyData(data).filter(r =>
      /^[A-Z]{3}$/.test(r.code) && r.code !== base && Number.isFinite(r.value) && r.value > 0);
    if (!rates.length) throw new Error();
    const raw = data.meta?.last_updated_at;
    const stamp = typeof raw === "string" && /(?:Z|[+-]\d\d:\d\d)$/i.test(raw) ? Date.parse(raw) : NaN;
    return { rates, updated: Number.isFinite(stamp) ? stamp : null, received: Date.now() };
  } catch {
    throw new Error("Rates are unavailable.");
  }
}

export const fetchCurrencies = async (base: string): Promise<CurrencyType[]> =>
  (await fetchQuote(base || "VND")).rates;
