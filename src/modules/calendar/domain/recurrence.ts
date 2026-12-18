import { RRule } from "rrule";
import { addDays, diffDays, fromLocal, keyToUtc, minutesToTime, toLocal, utcToKey, type DateKey } from "@/shared/time";
import type { CalendarEvent, EventDraft, EventWhen } from "./event";

export type Occurrence = {
  key: string;
  event: CalendarEvent;
  /** Identifies the occurrence within its series, in the event's own zone. */
  date: DateKey;
  when: EventWhen;
};

const FREQ = { DAILY: RRule.DAILY, WEEKLY: RRule.WEEKLY, MONTHLY: RRule.MONTHLY };

/** The date an event starts on, read in its own zone. */
export const anchorDate = (when: EventWhen): DateKey =>
  when.kind === "allDay" ? when.startDate : toLocal(when.startsAt, when.timezone).date;

/** Moves an event to another date, keeping its wall-clock time and duration. */
function moveTo(when: EventWhen, date: DateKey): EventWhen {
  if (when.kind === "allDay") {
    return { kind: "allDay", startDate: date, endDate: addDays(date, diffDays(when.endDate, when.startDate)) };
  }
  const start = fromLocal(date, toLocal(when.startsAt, when.timezone).time, when.timezone);
  const duration = Date.parse(when.endsAt) - Date.parse(when.startsAt);
  return {
    ...when,
    startsAt: start.toISOString(),
    endsAt: new Date(start.getTime() + duration).toISOString(),
  };
}

/** Days touched in the viewer's zone. An event ending at midnight does not touch the next day. */
export function daySpan(when: EventWhen, timezone: string): { from: DateKey; to: DateKey } {
  if (when.kind === "allDay") return { from: when.startDate, to: when.endDate };
  return {
    from: toLocal(when.startsAt, timezone).date,
    to: toLocal(new Date(Date.parse(when.endsAt) - 1), timezone).date,
  };
}

/** Occurrences touching the inclusive range [from, to] in the viewer's zone. */
export function expandOccurrences(
  events: CalendarEvent[],
  from: DateKey,
  to: DateKey,
  timezone: string,
): Occurrence[] {
  return events.flatMap((event) =>
    occurrenceDates(event, from, to)
      .filter((date) => !event.excludedDates.includes(date))
      .map((date) => ({
        key: `${event.id}:${date}`,
        event,
        date,
        when: event.recurrence ? moveTo(event.when, date) : event.when,
      }))
      .filter(({ when }) => {
        const span = daySpan(when, timezone);
        return span.from <= to && span.to >= from;
      }),
  );
}

function occurrenceDates(event: CalendarEvent, from: DateKey, to: DateKey): DateKey[] {
  const anchor = anchorDate(event.when);
  if (!event.recurrence) return [anchor];

  // The rule runs on plain dates, so daylight saving changes cannot shift it.
  const rule = new RRule({
    freq: FREQ[event.recurrence.freq],
    interval: event.recurrence.interval,
    dtstart: keyToUtc(anchor),
    until: event.recurrence.until ? keyToUtc(event.recurrence.until) : null,
  });
  // Widen by the event length, plus a day for the difference between zones.
  const span =
    event.when.kind === "allDay"
      ? diffDays(event.when.endDate, event.when.startDate)
      : Math.ceil((Date.parse(event.when.endsAt) - Date.parse(event.when.startsAt)) / 86_400_000);
  return rule
    .between(keyToUtc(addDays(from, -span - 1)), keyToUtc(addDays(to, 1)), true)
    .map(utcToKey);
}

/** A series that ends before it starts would be saved but never shown. */
export const endsBeforeItStarts = ({ when, recurrence }: EventDraft) =>
  Boolean(recurrence?.until && recurrence.until < anchorDate(when));

/**
 * Applies an edit made on one occurrence to its whole series: the series keeps its own
 * first date, shifted by as many days as the occurrence was moved.
 */
export function applyToSeries(
  event: CalendarEvent,
  occurrenceDate: DateKey,
  draft: EventDraft,
): { draft: EventDraft; excludedDates: DateKey[] } {
  const when: EventWhen =
    draft.when.kind === "timed" && event.when.kind === "timed"
      ? { ...draft.when, timezone: event.when.timezone }
      : draft.when;
  const shift = diffDays(anchorDate(when), occurrenceDate);
  return {
    draft: { ...draft, when: moveTo(when, addDays(anchorDate(event.when), shift)) },
    excludedDates: event.excludedDates.map((date) => addDays(date, shift)),
  };
}

/** Moves an event by days and minutes of wall-clock time; all-day events ignore the minutes. */
export function shiftWhen(when: EventWhen, days: number, minutes: number, timezone: string): EventWhen {
  if (when.kind === "allDay") return moveTo(when, addDays(when.startDate, days));
  const start = toLocal(when.startsAt, timezone);
  const total = start.minutes + minutes;
  const carry = Math.floor(total / 1440);
  const startsAt = fromLocal(addDays(start.date, days + carry), minutesToTime(total - carry * 1440), timezone);
  const duration = Date.parse(when.endsAt) - Date.parse(when.startsAt);
  return {
    ...when,
    startsAt: startsAt.toISOString(),
    endsAt: new Date(startsAt.getTime() + duration).toISOString(),
  };
}
