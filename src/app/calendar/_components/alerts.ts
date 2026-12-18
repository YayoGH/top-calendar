import type { CalendarEvent } from "@/modules/calendar/domain/event";
import { expandOccurrences } from "@/modules/calendar/domain/recurrence";
import type { Alert } from "@/modules/notifications/domain/alert";
import type { Task } from "@/modules/tasks/domain/task";
import { addDays, fromLocal, toLocal, type DateKey } from "@/shared/time";

export const ALERT_DAYS_AHEAD = 14;
const ALL_DAY_HOUR = "09:00";

/** Turns events and tasks with a reminder into alerts, so neither module knows the other. */
export function buildAlerts(events: CalendarEvent[], tasks: Task[], today: DateKey, timezone: string): Alert[] {
  const alert = (id: string, title: string, at: Date, minutesBefore: number, body: string): Alert => {
    const fireAt = at.getTime() - minutesBefore * 60_000;
    return { key: `${id}@${fireAt}`, title, body, fireAt };
  };
  const fromEvents = expandOccurrences(events, addDays(today, -1), addDays(today, ALERT_DAYS_AHEAD), timezone).flatMap(
    ({ key, event, when }) => {
      if (event.reminderMinutes === null) return [];
      if (when.kind === "allDay") {
        const at = fromLocal(when.startDate, ALL_DAY_HOUR, timezone);
        return [alert(key, event.title, at, event.reminderMinutes, "Todo el día")];
      }
      const body = `Empieza a las ${toLocal(when.startsAt, timezone).time}`;
      return [alert(key, event.title, new Date(when.startsAt), event.reminderMinutes, body)];
    },
  );
  const fromTasks = tasks.flatMap((task) => {
    if (task.completed || task.reminderMinutes === null || !task.dueDate || !task.dueTime) return [];
    const at = fromLocal(task.dueDate, task.dueTime, timezone);
    return [alert(task.id, task.title, at, task.reminderMinutes, `Vence a las ${task.dueTime}`)];
  });
  return [...fromEvents, ...fromTasks];
}
