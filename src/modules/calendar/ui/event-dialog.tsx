"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import type { ActionResult } from "@/shared/errors";
import { fromLocal, toLocal } from "@/shared/time";
import { ReminderSelect } from "@/shared/ui/reminder-select";
import { createEventAction, deleteEventAction, editEventAction } from "../actions";
import type { Calendar, EventDraft, EventWhen, Recurrence } from "../domain/event";
import type { Occurrence } from "../domain/recurrence";

/** `occurrence` is null for a new event; `when` may differ from it after a drag. */
export type DialogTarget = { occurrence: Occurrence | null; when: EventWhen };

type Props = DialogTarget & { calendars: Calendar[]; timezone: string; onClose: () => void };

function initialTimes(when: EventWhen, timezone: string) {
  if (when.kind === "allDay") {
    return { startDate: when.startDate, endDate: when.endDate, startTime: "09:00", endTime: "10:00" };
  }
  const start = toLocal(when.startsAt, timezone);
  const end = toLocal(when.endsAt, timezone);
  return { startDate: start.date, startTime: start.time, endDate: end.date, endTime: end.time };
}

export function EventDialog({ occurrence, when, calendars, timezone, onClose }: Props) {
  const event = occurrence?.event;
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [scope, setScope] = useState<"occurrence" | "series">("occurrence");
  const [form, setForm] = useState({
    title: event?.title ?? "",
    description: event?.description ?? "",
    location: event?.location ?? "",
    calendarId: event?.calendarId ?? calendars[0]?.id ?? "",
    reminderMinutes: event ? event.reminderMinutes : 10,
    allDay: when.kind === "allDay",
    ...initialTimes(when, timezone),
    freq: event?.recurrence?.freq ?? ("" as Recurrence["freq"] | ""),
    interval: event?.recurrence?.interval ?? 1,
    until: event?.recurrence?.until ?? "",
  });
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  const recurring = Boolean(event?.recurrence);

  useEffect(() => dialog.current?.showModal(), []);

  function run(work: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await work();
      // Closing it, rather than only removing it, gives the focus back to the event.
      if (result.ok) dialog.current?.close();
      else setError(result.error);
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const draft: EventDraft = {
      title: form.title,
      description: form.description,
      location: form.location,
      calendarId: form.calendarId,
      reminderMinutes: form.reminderMinutes,
      when: form.allDay
        ? { kind: "allDay", startDate: form.startDate, endDate: form.endDate }
        : {
            kind: "timed",
            startsAt: fromLocal(form.startDate, form.startTime, timezone).toISOString(),
            endsAt: fromLocal(form.endDate, form.endTime, timezone).toISOString(),
            timezone,
          },
      recurrence: form.freq
        ? { freq: form.freq, interval: form.interval, until: form.until || null }
        : null,
    };
    run(() =>
      occurrence
        ? editEventAction({ id: occurrence.event.id, date: occurrence.date, scope }, draft)
        : createEventAction(draft),
    );
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="event-dialog-title"
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-xl bg-surface p-5 text-ink backdrop:bg-ink/40"
    >
      <form onSubmit={submit} className="grid gap-3.5">
        <h2 id="event-dialog-title" className="text-lg font-semibold">
          {event ? "Editar evento" : "Nuevo evento"}
        </h2>
        <label className="grid gap-1 text-sm">
          Título
          <input autoFocus required maxLength={200} className="field" value={form.title} onChange={(e) => set({ title: e.target.value })} />
        </label>

        {recurring && (
          <fieldset className="grid gap-1 text-sm">
            <legend className="mb-1">Aplicar a</legend>
            <label className="flex gap-2">
              <input type="radio" name="scope" checked={scope === "occurrence"} onChange={() => setScope("occurrence")} />
              Solo este evento
            </label>
            <label className="flex gap-2">
              <input type="radio" name="scope" checked={scope === "series"} onChange={() => setScope("series")} />
              Toda la serie
            </label>
          </fieldset>
        )}

        <label className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.allDay}
            onChange={(e) => set({ allDay: e.target.checked, reminderMinutes: e.target.checked ? null : 10 })}
          />
          Todo el día
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Empieza
            <input
              type="date"
              required
              className="field"
              value={form.startDate}
              onChange={(e) => {
                const startDate = e.target.value;
                set({ startDate, endDate: form.endDate < startDate ? startDate : form.endDate });
              }}
            />
            {!form.allDay && (
              <input type="time" required aria-label="Hora de inicio" className="field" value={form.startTime} onChange={(e) => set({ startTime: e.target.value })} />
            )}
          </label>
          <label className="grid gap-1 text-sm">
            Termina
            <input type="date" required min={form.startDate} className="field" value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} />
            {!form.allDay && (
              <input type="time" required aria-label="Hora de fin" className="field" value={form.endTime} onChange={(e) => set({ endTime: e.target.value })} />
            )}
          </label>
        </div>

        {!(recurring && scope === "occurrence") && (
          <div className="grid grid-cols-3 gap-3">
            <label className="grid gap-1 text-sm">
              Repetir
              <select className="field" value={form.freq} onChange={(e) => set({ freq: e.target.value as typeof form.freq })}>
                <option value="">Nunca</option>
                <option value="DAILY">Por días</option>
                <option value="WEEKLY">Por semanas</option>
                <option value="MONTHLY">Por meses</option>
              </select>
            </label>
            {form.freq && (
              <>
                <label className="grid gap-1 text-sm">
                  Cada
                  <input type="number" required min={1} max={99} className="field" value={form.interval || ""} onChange={(e) => set({ interval: Number(e.target.value) })} />
                </label>
                <label className="grid gap-1 text-sm">
                  Hasta (opcional)
                  <input type="date" className="field" value={form.until} onChange={(e) => set({ until: e.target.value })} />
                </label>
              </>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Calendario
            <select className="field" value={form.calendarId} onChange={(e) => set({ calendarId: e.target.value })}>
              {calendars.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <ReminderSelect value={form.reminderMinutes} allDay={form.allDay} onChange={(reminderMinutes) => set({ reminderMinutes })} />
        </div>
        <label className="grid gap-1 text-sm">
          Lugar
          <input maxLength={300} className="field" value={form.location} onChange={(e) => set({ location: e.target.value })} />
        </label>
        <label className="grid gap-1 text-sm">
          Notas
          <textarea rows={2} maxLength={5000} className="field" value={form.description} onChange={(e) => set({ description: e.target.value })} />
        </label>

        {error && <p role="alert" className="text-sm text-now">{error}</p>}
        <div className="flex gap-2">
          {occurrence && (
            <button
              type="button"
              className="btn mr-auto text-now"
              disabled={pending}
              onClick={() => run(() => deleteEventAction({ id: occurrence.event.id, date: occurrence.date, scope }))}
            >
              {recurring && scope === "series" ? "Eliminar serie" : "Eliminar"}
            </button>
          )}
          <button type="button" className="btn ml-auto" onClick={() => dialog.current?.close()}>Cancelar</button>
          <button className="btn-primary" disabled={pending}>Guardar</button>
        </div>
      </form>
    </dialog>
  );
}
