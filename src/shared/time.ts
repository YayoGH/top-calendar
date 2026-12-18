import { TZDate } from "@date-fns/tz";

/** A calendar date as YYYY-MM-DD. It sorts and compares correctly as a string. */
export type DateKey = string;

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, "0");

export const keyToUtc = (key: DateKey) => new Date(`${key}T00:00:00Z`);
export const utcToKey = (date: Date): DateKey => date.toISOString().slice(0, 10);

export function isDateKey(value: unknown): value is DateKey {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = keyToUtc(value);
  return !Number.isNaN(date.getTime()) && utcToKey(date) === value;
}

export const addDays = (key: DateKey, days: number): DateKey =>
  utcToKey(new Date(keyToUtc(key).getTime() + days * DAY_MS));

export const diffDays = (a: DateKey, b: DateKey): number =>
  Math.round((keyToUtc(a).getTime() - keyToUtc(b).getTime()) / DAY_MS);

/** First day of the month `months` away from the one containing `key`. */
export function startOfMonth(key: DateKey, months = 0): DateKey {
  const d = keyToUtc(key);
  return utcToKey(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1)));
}

/** Weeks start on Monday. */
export const startOfWeek = (key: DateKey): DateKey =>
  addDays(key, -((keyToUtc(key).getUTCDay() + 6) % 7));

export const daysFrom = (key: DateKey, count: number): DateKey[] =>
  Array.from({ length: count }, (_, i) => addDays(key, i));

/** Wall-clock date and time in a zone. */
export function toLocal(instant: Date | string, timezone: string) {
  const d = new TZDate(new Date(instant).getTime(), timezone);
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` as DateKey,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    minutes: d.getHours() * 60 + d.getMinutes(),
  };
}

/** The instant at which a zone's clocks show the given date and HH:mm. */
export function fromLocal(date: DateKey, time: string, timezone: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  return new Date(new TZDate(y, m - 1, d, h, min, timezone).getTime());
}

export const minutesToTime = (minutes: number) =>
  `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

export function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const formatKey = (key: DateKey, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es", { ...options, timeZone: "UTC" }).format(keyToUtc(key));
