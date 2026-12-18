import { z } from "zod";
import { isDateKey, isTimezone, type DateKey } from "@/shared/time";

export const CALENDAR_COLORS = ["cobalt", "teal", "plum", "amber", "rose"] as const;
export type CalendarColor = (typeof CALENDAR_COLORS)[number];

export const calendarDraftSchema = z.object({
  name: z.string().trim().min(1, "Escribe un nombre para el calendario.").max(80),
  color: z.enum(CALENDAR_COLORS),
});
export type CalendarDraft = z.infer<typeof calendarDraftSchema>;
export type Calendar = CalendarDraft & { id: string };

const dateKey = z.custom<DateKey>(isDateKey, "La fecha no es válida.");

const whenSchema = z
  .discriminatedUnion("kind", [
    z.object({
      kind: z.literal("timed"),
      startsAt: z.iso.datetime(),
      endsAt: z.iso.datetime(),
      timezone: z.string().refine(isTimezone, "La zona horaria no es válida."),
    }),
    /** Both dates are inclusive. */
    z.object({ kind: z.literal("allDay"), startDate: dateKey, endDate: dateKey }),
  ])
  .refine(
    (w) =>
      w.kind === "timed"
        ? Date.parse(w.endsAt) > Date.parse(w.startsAt)
        : w.endDate >= w.startDate,
    "El final debe ser posterior al inicio.",
  );
export type EventWhen = z.infer<typeof whenSchema>;

export const recurrenceSchema = z.object({
  freq: z.enum(["DAILY", "WEEKLY", "MONTHLY"]),
  interval: z.number().int().min(1, "Repite al menos cada 1.").max(99, "Repite como mucho cada 99."),
  until: dateKey.nullable(),
});
export type Recurrence = z.infer<typeof recurrenceSchema>;

export const eventDraftSchema = z.object({
  calendarId: z.uuid("Elige un calendario."),
  title: z.string().trim().min(1, "Escribe un título.").max(200),
  description: z.string().trim().max(5000),
  location: z.string().trim().max(300),
  when: whenSchema,
  recurrence: recurrenceSchema.nullable(),
  reminderMinutes: z.number().int().min(0).max(1440).nullable(),
});
export type EventDraft = z.infer<typeof eventDraftSchema>;

/** `excludedDates` are occurrence dates removed from the series, in the event's zone. */
export type CalendarEvent = EventDraft & { id: string; excludedDates: DateKey[] };
