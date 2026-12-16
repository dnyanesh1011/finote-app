export const MONEY_VERSION = 2 as const;
export const LEGACY_CURRENCY_CODE = "USD";
export const SUPPORTED_CURRENCY_CODES: readonly string[] = [
  "USD",
  "INR",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "NZD",
  "CHF",
  "SGD",
  "AED",
  "BDT",
  "BRL",
  "CNY",
  "MXN",
  "NOK",
  "PKR",
  "PLN",
  "SAR",
  "SEK",
  "ZAR",
] as const;

type MoneyRecord = object;

const field = (record: MoneyRecord, key: string): unknown =>
  Reflect.get(record, key);

const isSupportedCurrencyCode = (currencyCode: string): boolean =>
  /^[A-Z]{3}$/.test(currencyCode);

export const isCloudinarySecureUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
};

export const majorToMinorUnits = (value: number): number => {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("Amount must be a finite positive value.");
  }
  const decimal = value.toString();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(decimal);
  if (!match) {
    throw new Error("Enter an amount with no more than two decimal places.");
  }
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const minorUnits = whole * 100 + fraction;
  if (!Number.isSafeInteger(minorUnits)) {
    throw new Error("Amount exceeds the supported exact calculation range.");
  }
  return minorUnits;
};

export const normalizeDecimalInput = (value: string): string => {
  const cleaned = value.replace(/[^\d.,]/g, "").replace(/,/g, ".");
  const [whole, ...fraction] = cleaned.split(".");
  return fraction.length
    ? `${whole}.${fraction.join("")}`
    : whole;
};

export const legacyMajorToMinorUnits = (value: number): number => {
  if (!Number.isSafeInteger(value)) {
    throw new Error("Legacy amount must be a safe whole major-unit value.");
  }
  const minorUnits = value * 100;
  if (!Number.isSafeInteger(minorUnits)) {
    throw new Error("Legacy amount exceeds the supported calculation range.");
  }
  return minorUnits;
};

export const minorUnitsToMajor = (minorUnits: number): number => {
  if (!Number.isSafeInteger(minorUnits)) {
    throw new Error("Minor-unit amount must be a safe integer.");
  }
  return minorUnits / 100;
};

export const readMoneyMinorUnits = (
  record: MoneyRecord,
  majorField = "amount",
  minorField = "amountMinorUnits"
): number => {
  if (field(record, "moneyVersion") === MONEY_VERSION) {
    const minorUnits = field(record, minorField);
    if (typeof minorUnits !== "number" || !Number.isSafeInteger(minorUnits)) {
      throw new Error(`Invalid ${minorField} in version 2 money record.`);
    }
    return minorUnits;
  }
  const legacyAmount = field(record, majorField);
  if (typeof legacyAmount !== "number") {
    throw new Error(`Missing legacy ${majorField} amount.`);
  }
  return legacyMajorToMinorUnits(legacyAmount);
};

export const readCurrencyCode = (record: MoneyRecord): string => {
  const code = field(record, "currencyCode") ?? LEGACY_CURRENCY_CODE;
  if (typeof code !== "string" || !isSupportedCurrencyCode(code)) {
    throw new Error("Currency code must be a three-letter ISO code.");
  }
  try {
    new Intl.NumberFormat(code === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency: code,
    });
  } catch {
    throw new Error(`Unsupported currency code: ${code}.`);
  }
  return code;
};

export const readTwoDecimalCurrencyCode = (record: MoneyRecord): string => {
  const code = readCurrencyCode(record);
  if (!SUPPORTED_CURRENCY_CODES.includes(code)) {
    throw new Error(`Currency ${code} is not enabled for financial records.`);
  }
  const fractionDigits = new Intl.NumberFormat(
    code === "INR" ? "en-IN" : "en-US",
    { style: "currency", currency: code }
  ).resolvedOptions().maximumFractionDigits;
  if (fractionDigits !== 2) {
    throw new Error(`Currency ${code} does not use two decimal places.`);
  }
  return code;
};

export const formatCurrency = (
  majorAmount: number,
  currencyCode = LEGACY_CURRENCY_CODE,
  options: {
    locale?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  } = {}
): string => {
  readCurrencyCode({ currencyCode });
  const defaultFractionDigits = new Intl.NumberFormat(
    options.locale ?? (currencyCode === "INR" ? "en-IN" : "en-US"),
    { style: "currency", currency: currencyCode }
  ).resolvedOptions().maximumFractionDigits;
  return new Intl.NumberFormat(
    options.locale ?? (currencyCode === "INR" ? "en-IN" : "en-US"),
    {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits:
        options.minimumFractionDigits ?? defaultFractionDigits,
      maximumFractionDigits:
        options.maximumFractionDigits ?? defaultFractionDigits,
    }
  ).format(majorAmount);
};

export const formatMinorCurrency = (
  minorUnits: number,
  currencyCode = LEGACY_CURRENCY_CODE
): string => formatCurrency(minorUnitsToMajor(minorUnits), currencyCode);

export const formatWalletAggregate = (
  wallets: MoneyRecord[],
  majorField: "amount" | "totalIncome" | "totalExpenses",
  minorField:
    | "amountMinorUnits"
    | "totalIncomeMinorUnits"
    | "totalExpensesMinorUnits"
): string => {
  const totals = new Map<string, number>();
  for (const wallet of wallets) {
    const currencyCode = readCurrencyCode(wallet);
    const amount = readMoneyMinorUnits(wallet, majorField, minorField);
    const total = (totals.get(currencyCode) ?? 0) + amount;
    if (!Number.isSafeInteger(total)) {
      throw new Error("Wallet totals exceed the safe calculation range.");
    }
    totals.set(currencyCode, total);
  }
  if (totals.size === 0) return formatCurrency(0, LEGACY_CURRENCY_CODE);
  return Array.from(totals.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currencyCode, amount]) => formatMinorCurrency(amount, currencyCode))
    .join(" · ");
};

export const formatChartAxisCurrency = (
  majorAmount: number,
  currencyCode = LEGACY_CURRENCY_CODE
): string => {
  readCurrencyCode({ currencyCode });
  return new Intl.NumberFormat(
    currencyCode === "INR" ? "en-IN" : "en-US",
    {
      style: "currency",
      currency: currencyCode,
      notation: "compact",
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }
  ).format(majorAmount);
};
