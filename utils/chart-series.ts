import type { report } from "./analytics";
import type { Activity } from "./dashboard";
import { groupTransactionsByPeriod } from "./transaction-statistics";

export type ReportData = NonNullable<ReturnType<typeof report>>;
export type Bucket = ReportData["buckets"][number];

// December anchors the rolling twelve buckets to the selected UTC calendar year.
export function yearMonths(items: Activity[], year: string) {
  const end = new Date(year + "-12-01T00:00:00Z");
  return groupTransactionsByPeriod(items, "monthly", end).stats;
}

export function domain(values: number[]) {
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const span = high - low;
  const ticks = span === 0 ? [0] : low && high ? [high, 0, low] :
    [high, Math.trunc((high + low) / 2), low];
  return {
    ticks: [...new Set(ticks)],
    position: (value: number) => span ? (high - value) / span : 0.5,
  };
}

export function savingsLabel({ income, net, savings }: Pick<ReportData, "income" | "net" | "savings">) {
  if (!income) return "Unavailable";
  if (savings) return savings;
  if (net >= 0) return "Unavailable";
  const magnitude = -net / income * 100;
  return magnitude < 0.1 ? "Loss under 0.1%" : "-" + magnitude.toFixed(1) + "%";
}

export function portions({ categories, expense }: Pick<ReportData, "categories" | "expense">) {
  if (!expense) return [];
  let sum = 0;
  return categories.map(([key, minor]) => {
    const start = sum / expense;
    sum += minor;
    const fraction = minor / expense;
    const percent = fraction < 0.001 ? "<0.1%" : minor < expense && fraction > 0.999
      ? ">99.9%" : (fraction * 100).toFixed(1) + "%";
    return { key, minor, start, fraction, percent };
  });
}
