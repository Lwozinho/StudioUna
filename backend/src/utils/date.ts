const BRAZIL_TIMEZONE = "America/Sao_Paulo";
const BRAZIL_UTC_OFFSET_HOURS = -3;

export interface TimeInterval {
  startsAt: Date;
  endsAt: Date;
}

export function getBrazilDayRangeUtc(dateIso: string): TimeInterval {
  const [yearStr, monthStr, dayStr] = dateIso.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const startsAt = new Date(
    Date.UTC(year, month - 1, day, -BRAZIL_UTC_OFFSET_HOURS, 0, 0, 0),
  );
  const endsAt = new Date(startsAt.getTime() + 24 * 60 * 60 * 1000 - 1);

  return { startsAt, endsAt };
}

export function getBrazilMonthRangeUtc(yearMonth: string): TimeInterval {
  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);

  const startsAt = new Date(
    Date.UTC(year, month - 1, 1, -BRAZIL_UTC_OFFSET_HOURS, 0, 0, 0),
  );
  const nextMonthStart = new Date(
    Date.UTC(year, month, 1, -BRAZIL_UTC_OFFSET_HOURS, 0, 0, 0),
  );
  const endsAt = new Date(nextMonthStart.getTime() - 1);

  return { startsAt, endsAt };
}

export function getTodayBrazilIso(referenceDate: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: BRAZIL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(referenceDate);
}

export function formatTimeBrazil(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: BRAZIL_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function hasTimeOverlap(first: TimeInterval, second: TimeInterval): boolean {
  return (
    first.startsAt.getTime() < second.endsAt.getTime() &&
    second.startsAt.getTime() < first.endsAt.getTime()
  );
}
