"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useOptimistic, useState, useSyncExternalStore, useTransition } from "react";
import { signOut } from "@/modules/auth/actions";
import { editEventAction } from "@/modules/calendar/actions";
import type { Calendar, CalendarEvent, EventWhen } from "@/modules/calendar/domain/event";
import { expandOccurrences, type Occurrence } from "@/modules/calendar/domain/recurrence";
import { CalendarList } from "@/modules/calendar/ui/calendar-list";
import { EventDialog, type DialogTarget } from "@/modules/calendar/ui/event-dialog";
import { MonthGrid, TimeGrid } from "@/modules/calendar/ui/time-grid";
import { ReminderCenter } from "@/modules/notifications/ui/reminder-center";
import type { Task } from "@/modules/tasks/domain/task";
import { TaskPanel } from "@/modules/tasks/ui/task-panel";
import { addDays, daysFrom, formatKey, fromLocal, minutesToTime, startOfMonth, startOfWeek, toLocal, type DateKey } from "@/shared/time";
import { buildAlerts } from "./alerts";

export type View = "month" | "week" | "day";
const VIEW_LABELS: Record<View, string> = { month: "Mes", week: "Semana", day: "Día" };

type Props = {
  /** The nickname, or the email of someone who has not picked one. */
  userName: string;
  isDemo: boolean;
  view: View;
  date: DateKey | null;
  calendars: Calendar[];
  events: CalendarEvent[];
  upcoming: CalendarEvent[];
  tasks: Task[];
};

const noSubscription = () => () => {};

/** Dates depend on the visitor's zone, which only the browser knows, so the server renders none. */
export function Workspace(props: Props) {
  const timezone = useSyncExternalStore(
    noSubscription,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  );
  if (!timezone) return <p className="p-6 text-muted">Cargando tu calendario…</p>;
  return <Loaded {...props} timezone={timezone} />;
}

const href = (view: View, date: DateKey) => `/calendar?view=${view}&date=${date}`;

function visibleDays(view: View, date: DateKey): DateKey[] {
  if (view === "day") return [date];
  if (view === "week") return daysFrom(startOfWeek(date), 7);
  return daysFrom(startOfWeek(startOfMonth(date)), 42);
}

function step(view: View, date: DateKey, direction: 1 | -1): DateKey {
  if (view === "month") return startOfMonth(date, direction);
  return addDays(date, direction * (view === "week" ? 7 : 1));
}

function Loaded({ userName, isDemo, view, date: requested, calendars, events, upcoming, tasks, timezone }: Props & { timezone: string }) {
  const router = useRouter();
  const [now, setNow] = useState(() => new Date());
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [dialog, setDialog] = useState<DialogTarget | null>(null);
  const [moveError, setMoveError] = useState<string>();
  const [, startTransition] = useTransition();
  const [shown, moveOptimistically] = useOptimistic(
    events,
    (current, moved: { id: string; when: EventWhen }) =>
      current.map((e) => (e.id === moved.id ? { ...e, when: moved.when } : e)),
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    // Picks up changes made on another device.
    const refresh = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  const today = toLocal(now, timezone).date;
  const date = requested ?? today;
  const days = visibleDays(view, date);
  const occurrences = expandOccurrences(
    shown.filter((e) => !hidden.has(e.calendarId)),
    days[0],
    days[days.length - 1],
    timezone,
  );
  const alerts = useMemo(() => buildAlerts(upcoming, tasks, today, timezone), [upcoming, tasks, today, timezone]);

  function create(day: DateKey, startMinute: number) {
    const start = fromLocal(day, minutesToTime(startMinute), timezone);
    const end = new Date(start.getTime() + 3_600_000);
    setDialog({
      occurrence: null,
      when: { kind: "timed", startsAt: start.toISOString(), endsAt: end.toISOString(), timezone },
    });
  }

  function move(occurrence: Occurrence, when: EventWhen) {
    // A series needs the user to say whether the move applies to all of it.
    if (occurrence.event.recurrence) return setDialog({ occurrence, when });
    startTransition(async () => {
      moveOptimistically({ id: occurrence.event.id, when });
      const target = { id: occurrence.event.id, date: occurrence.date, scope: "series" as const };
      const result = await editEventAction(target, { ...occurrence.event, when });
      setMoveError(result.ok ? undefined : result.error);
    });
  }

  const grid = {
    days,
    occurrences,
    timezone,
    now,
    colorOf: (id: string) => calendars.find((c) => c.id === id)?.color ?? "cobalt",
    dayHref: (day: DateKey) => href("day", day),
    renderDayExtras: (day: DateKey) =>
      tasks
        .filter((t) => t.dueDate === day && !t.completed)
        .map((t) => (
          <span key={t.id} className="truncate rounded border border-dashed border-muted px-1.5 text-xs">
            {t.dueTime} {t.title}
          </span>
        )),
    onOpen: (occurrence: Occurrence) => setDialog({ occurrence, when: occurrence.when }),
    onCreate: create,
    onMove: move,
  };

  return (
    <div className="flex min-h-dvh flex-col gap-3 p-3 md:h-dvh">
      <header className="flex flex-wrap items-center gap-2">
        <p className="mr-3 text-3xl font-bold tracking-tight">TOP</p>
        <Link href={href(view, today)} className="btn">Hoy</Link>
        <Link href={href(view, step(view, date, -1))} className="btn" aria-label="Anterior">‹</Link>
        <Link href={href(view, step(view, date, 1))} className="btn" aria-label="Siguiente">›</Link>
        <h1 className="mx-2 text-xl font-semibold first-letter:uppercase">
          {formatKey(date, { month: "long", year: "numeric", ...(view === "day" && { day: "numeric", weekday: "long" }) })}
        </h1>
        <nav aria-label="Vista" className="ml-auto flex gap-1">
          {(Object.keys(VIEW_LABELS) as View[]).map((v) => (
            <Link key={v} href={href(v, date)} aria-current={v === view ? "page" : undefined} className={v === view ? "btn-primary" : "btn"}>
              {VIEW_LABELS[v]}
            </Link>
          ))}
        </nav>
        <ReminderCenter alerts={alerts} />
      </header>

      {moveError && <p role="alert" className="text-sm text-now">{moveError}</p>}

      <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row">
        <main className="h-[75dvh] min-w-0 md:order-2 md:h-auto md:flex-1">
          {view === "month" ? <MonthGrid {...grid} month={date.slice(0, 7)} /> : <TimeGrid key={view} {...grid} />}
        </main>
        <aside className="flex flex-col gap-6 md:order-1 md:w-64 md:overflow-y-auto md:p-1">
          <button className="btn-primary" onClick={() => create(date, 9 * 60)}>Crear evento</button>
          <TaskPanel tasks={tasks} today={today} />
          <CalendarList
            calendars={calendars}
            hidden={hidden}
            onToggle={(id) => {
              const next = new Set(hidden);
              if (!next.delete(id)) next.add(id);
              setHidden(next);
            }}
          />
          <form action={signOut} className="mt-auto grid gap-2 text-sm">
            {isDemo ? (
              <span className="text-muted">Demo: se borra a las 24 horas</span>
            ) : (
              <Link href="/cuenta" className="flex items-center gap-2.5 rounded-md border border-line bg-surface p-2 hover:bg-canvas">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-accent font-semibold text-white">
                  {[...userName][0]?.toUpperCase()}
                </span>
                <span className="grid min-w-0">
                  <span className="truncate font-medium">{userName}</span>
                  <span className="text-xs text-muted">Tu cuenta</span>
                </span>
              </Link>
            )}
            <button className="btn">{isDemo ? "Salir de la demo" : "Cerrar sesión"}</button>
          </form>
        </aside>
      </div>

      {dialog && <EventDialog {...dialog} calendars={calendars} timezone={timezone} onClose={() => setDialog(null)} />}
    </div>
  );
}
