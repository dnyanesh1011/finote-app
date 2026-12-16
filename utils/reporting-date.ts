export type ReportingPeriod = "weekly" | "monthly" | "yearly";

export const utcDateKey = (date: Date): string =>
  date.toISOString().slice(0, 10);

export const utcMonthKey = (date: Date): string =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;

export const utcYearKey = (date: Date): string =>
  String(date.getUTCFullYear());

export const utcCalendarDateForPicker = (date: Date): Date =>
  new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

export const utcMidnightFromPickerDate = (date: Date): Date =>
  new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));

export const formatUtcCalendarDate = (date: Date): string =>
  new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);

export const getUtcReportingRange = (
  period: ReportingPeriod,
  now = new Date(),
  firstTransactionDate?: Date
): { start: Date; endExclusive: Date } => {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();

  if (period === "weekly") {
    const start = new Date(Date.UTC(year, month, day - 6));
    return { start, endExclusive: new Date(Date.UTC(year, month, day + 1)) };
  }
  if (period === "monthly") {
    return {
      start: new Date(Date.UTC(year, month - 11, 1)),
      endExclusive: new Date(Date.UTC(year, month + 1, 1)),
    };
  }
  const firstYear = firstTransactionDate
    ? firstTransactionDate.getUTCFullYear()
    : year;
  return {
    start: new Date(Date.UTC(firstYear, 0, 1)),
    endExclusive: new Date(Date.UTC(year + 1, 0, 1)),
  };
};

export const getUtcWeekDays = (now = new Date()) => {
  const range = getUtcReportingRange("weekly", now);
  const days = [];
  for (let timestamp = range.start.getTime(); timestamp < range.endExclusive.getTime(); timestamp += 86_400_000) {
    const date = new Date(timestamp);
    days.push({
      date: utcDateKey(date),
      day: new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        timeZone: "UTC",
      }).format(date),
      income: 0,
      expense: 0,
    });
  }
  return days;
};

export const getUtcMonths = (now = new Date()) => {
  const range = getUtcReportingRange("monthly", now);
  const months = [];
  for (let timestamp = range.start.getTime(); timestamp < range.endExclusive.getTime(); ) {
    const date = new Date(timestamp);
    const label = new Intl.DateTimeFormat("en-US", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    }).format(date);
    months.push({
      month: label,
      key: utcMonthKey(date),
      income: 0,
      expense: 0,
    });
    timestamp = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
  }
  return months;
};

export const getUtcYears = (startYear: number, endYear: number) => {
  const years = [];
  for (let year = startYear; year <= endYear; year += 1) {
    years.push({ year: String(year), income: 0, expense: 0 });
  }
  return years;
};
