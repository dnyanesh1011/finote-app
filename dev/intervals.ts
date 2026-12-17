export const sampleLimit = 2048;
export const windowMs = 8000;

export function summarizeIntervals(values: number[]) {
  const sorted = values.filter(x => Number.isFinite(x) && x > 0).sort((a, b) => a - b);
  const n = sorted.length;
  if (!n) return null;
  const at = (p: number) => sorted[Math.ceil(n * p) - 1];
  const median = at(0.5);
  const duration = sorted.reduce((sum, value) => sum + value, 0);
  return { n, duration, median, p95: at(0.95), p99: at(0.99), max: at(1),
    frequency: 1000 * n / duration, long: sorted.filter(x => x > median * 1.5).length,
    severe: sorted.filter(x => x > median * 2.5).length };
}
