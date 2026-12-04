const BRAZIL_TIMEZONE = "America/Sao_Paulo";

export function getTodayIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BRAZIL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function getCurrentMonthIso(): string {
  return getTodayIso().slice(0, 7);
}

export function formatTime(isoDate: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: BRAZIL_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(isoDate));
}

export function formatDateShort(isoDate: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: BRAZIL_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(isoDate));
}

export function formatPlainDate(dateOnlyIso: string): string {
  const [year, month, day] = dateOnlyIso.slice(0, 10).split("-");
  if (!year || !month || !day) {
    return dateOnlyIso;
  }
  return `${day}/${month}/${year}`;
}

export function buildBrazilIsoDateTime(dateIso: string, timeHm: string): string {
  return new Date(`${dateIso}T${timeHm}:00-03:00`).toISOString();
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("55") && digits.length >= 12 ? digits.slice(2) : digits;
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  }
  return phone;
}

export function formatBirthdayDisplay(
  birthDay: number | null,
  birthMonth: number | null,
  birthYear?: number | null,
): string | null {
  if (!birthDay || !birthMonth) {
    return null;
  }
  const dd = String(birthDay).padStart(2, "0");
  const mm = String(birthMonth).padStart(2, "0");
  return birthYear ? `${dd}/${mm}/${birthYear}` : `${dd}/${mm}`;
}
