import type { EventDraft } from "@/modules/calendar/domain/event";
import type { TaskDraft } from "@/modules/tasks/domain/task";
import { addDays, fromLocal, startOfWeek, type DateKey } from "@/shared/time";

type Calendars = { personal: string; work: string };

/** A believable week around the visitor's today, showing what TOP can do. */
export function sampleData(today: DateKey, timezone: string, calendars: Calendars) {
  const monday = startOfWeek(today);
  const event = (
    calendarId: string,
    title: string,
    day: DateKey,
    start: string,
    end: string,
    extra: Partial<EventDraft> = {},
  ): EventDraft => ({
    calendarId,
    title,
    description: "",
    location: "",
    when: {
      kind: "timed",
      startsAt: fromLocal(day, start, timezone).toISOString(),
      endsAt: fromLocal(day, end, timezone).toISOString(),
      timezone,
    },
    recurrence: null,
    reminderMinutes: 10,
    ...extra,
  });
  const { personal, work } = calendars;

  const events: EventDraft[] = [
    event(work, "Reunión de equipo", monday, "09:30", "10:00", {
      recurrence: { freq: "WEEKLY", interval: 1, until: null },
      location: "Videollamada",
    }),
    event(personal, "Gimnasio", monday, "07:30", "08:30", {
      recurrence: { freq: "DAILY", interval: 2, until: null },
    }),
    event(work, "Revisión de diseño", addDays(monday, 1), "11:00", "12:30", {
      description: "Repasar los comentarios sobre la vista de semana.",
    }),
    event(work, "Llamada con Ana", addDays(monday, 1), "12:00", "13:00"),
    event(personal, "Comida con Leo", today, "14:00", "15:00", { location: "Café Central" }),
    event(work, "Presentación del proyecto", addDays(today, 1), "10:00", "11:30"),
    event(personal, "Escapada a la costa", today, "00:00", "01:00", {
      when: { kind: "allDay", startDate: addDays(monday, 5), endDate: addDays(monday, 6) },
      reminderMinutes: null,
    }),
  ];
  const tasks: TaskDraft[] = [
    { title: "Preparar las diapositivas", dueDate: today, dueTime: "18:00", reminderMinutes: 30 },
    { title: "Reservar el hotel", dueDate: addDays(today, 2), dueTime: null, reminderMinutes: null },
    { title: "Arrastra un evento a otra hora", dueDate: null, dueTime: null, reminderMinutes: null },
  ];
  return { events, tasks };
}
