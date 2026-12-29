import "server-only";
import { z } from "zod";
import type { Supabase } from "@/shared/supabase";
import { addDays } from "@/shared/time";
import type { CalendarRepository, EventRepository } from "../application/ports";
import { CALENDAR_COLORS, recurrenceSchema, type CalendarEvent, type EventDraft } from "../domain/event";

const PAGE_SIZE = 1000;

const eventRow = z.object({
  id: z.string(),
  calendar_id: z.string(),
  title: z.string(),
  description: z.string(),
  location: z.string(),
  starts_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  timezone: z.string().nullable(),
  start_date: z.string().nullable(),
  end_date: z.string().nullable(),
  rrule: z.string().nullable(),
  recurrence_until: z.string().nullable(),
  excluded_dates: z.array(z.string()),
  reminder_minutes: z.number().nullable(),
});
const EVENT_COLUMNS = Object.keys(eventRow.shape).join(",");

function toEvent(input: unknown): CalendarEvent {
  const row = eventRow.parse(input);
  const rule = row.rrule?.match(/^FREQ=(\w+);INTERVAL=(\d+)$/);
  return {
    id: row.id,
    calendarId: row.calendar_id,
    title: row.title,
    description: row.description,
    location: row.location,
    when:
      row.starts_at && row.ends_at && row.timezone
        ? {
            kind: "timed",
            startsAt: new Date(row.starts_at).toISOString(),
            endsAt: new Date(row.ends_at).toISOString(),
            timezone: row.timezone,
          }
        : { kind: "allDay", startDate: row.start_date!, endDate: row.end_date! },
    recurrence: rule
      ? recurrenceSchema.parse({ freq: rule[1], interval: Number(rule[2]), until: row.recurrence_until })
      : null,
    excludedDates: row.excluded_dates,
    reminderMinutes: row.reminder_minutes,
  };
}

function toRow({ when, recurrence, ...draft }: EventDraft) {
  const timed = when.kind === "timed" ? when : null;
  const allDay = when.kind === "allDay" ? when : null;
  return {
    calendar_id: draft.calendarId,
    title: draft.title,
    description: draft.description,
    location: draft.location,
    starts_at: timed?.startsAt ?? null,
    ends_at: timed?.endsAt ?? null,
    timezone: timed?.timezone ?? null,
    start_date: allDay?.startDate ?? null,
    end_date: allDay?.endDate ?? null,
    rrule: recurrence ? `FREQ=${recurrence.freq};INTERVAL=${recurrence.interval}` : null,
    recurrence_until: recurrence?.until ?? null,
    reminder_minutes: draft.reminderMinutes,
  };
}

export function supabaseEventRepository(db: Supabase): EventRepository {
  return {
    async listForRange(from, to) {
      const events: CalendarEvent[] = [];
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data } = await db
          .from("events")
          .select(EVENT_COLUMNS)
          // One extra day on each side covers every time zone.
          .or(`starts_at.lt.${addDays(to, 2)},start_date.lte.${to}`)
          .or(
            `and(rrule.is.null,ends_at.gt.${addDays(from, -1)}),` +
              `and(rrule.is.null,end_date.gte.${from}),` +
              `and(rrule.not.is.null,recurrence_until.is.null),` +
              `recurrence_until.gte.${addDays(from, -31)}`,
          )
          .order("id")
          .range(offset, offset + PAGE_SIZE - 1)
          .throwOnError();
        events.push(...data.map(toEvent));
        if (data.length < PAGE_SIZE) return events;
      }
    },
    async find(id) {
      const { data } = await db.from("events").select(EVENT_COLUMNS).eq("id", id).maybeSingle().throwOnError();
      return data ? toEvent(data) : null;
    },
    async create(draft) {
      await db.from("events").insert(toRow(draft)).throwOnError();
    },
    async update(id, draft, excludedDates) {
      await db
        .from("events")
        .update({ ...toRow(draft), excluded_dates: excludedDates })
        .eq("id", id)
        .throwOnError();
    },
    async delete(id) {
      await db.from("events").delete().eq("id", id).throwOnError();
    },
    async excludeOccurrence(id, date) {
      await db.rpc("exclude_event_occurrence", { p_event_id: id, p_date: date }).throwOnError();
    },
    async replaceOccurrence(id, date, draft) {
      await db
        .rpc("replace_event_occurrence", { p_event_id: id, p_date: date, p_event: toRow(draft) })
        .throwOnError();
    },
  };
}

const calendarRows = z.array(
  z.object({ id: z.string(), name: z.string(), color: z.enum(CALENDAR_COLORS) }),
);

export function supabaseCalendarRepository(db: Supabase): CalendarRepository {
  return {
    async list() {
      const { data } = await db.from("calendars").select("id,name,color").order("created_at").throwOnError();
      return calendarRows.parse(data);
    },
    async create(draft) {
      await db.from("calendars").insert(draft).throwOnError();
    },
    async update(id, draft) {
      await db.from("calendars").update(draft).eq("id", id).throwOnError();
    },
    async delete(id) {
      await db.from("calendars").delete().eq("id", id).throwOnError();
    },
  };
}
