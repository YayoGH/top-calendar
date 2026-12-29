"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { ActionResult } from "@/shared/errors";
import { deleteCalendarAction, saveCalendarAction } from "../actions";
import { CALENDAR_COLORS, type Calendar, type CalendarColor } from "../domain/event";
import { COLORS } from "./colors";

type Props = { calendars: Calendar[]; hidden: ReadonlySet<string>; onToggle: (id: string) => void };

const NEW = "new";

export function CalendarList({ calendars, hidden, onToggle }: Props) {
  /** The calendar whose form is open, or NEW. */
  const [editing, setEditing] = useState<string | null>(null);
  const close = () => setEditing(null);
  return (
    <section className="grid gap-2">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Calendarios</h2>
        <button className="text-sm text-accent underline" onClick={() => setEditing(editing === NEW ? null : NEW)}>
          {editing === NEW ? "Cancelar" : "Añadir"}
        </button>
      </div>
      {editing === NEW && <CalendarForm onDone={close} />}
      <ul className="grid gap-2">
        {calendars.map((c) => (
          <li key={c.id}>
            {editing === c.id ? (
              <CalendarForm calendar={c} canDelete={calendars.length > 1} onDone={close} />
            ) : (
              <div className="flex items-center gap-2 text-sm">
                <label className="flex min-w-0 flex-1 items-center gap-2">
                  <input type="checkbox" checked={!hidden.has(c.id)} onChange={() => onToggle(c.id)} />
                  <span className={`size-3 shrink-0 rounded-sm ${COLORS[c.color].dot}`} />
                  <span className="truncate">{c.name}</span>
                </label>
                <button className="text-accent underline" aria-label={`Editar ${c.name}`} onClick={() => setEditing(c.id)}>
                  Editar
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

type FormProps = { calendar?: Calendar; canDelete?: boolean; onDone: () => void };

function CalendarForm({ calendar, canDelete = false, onDone }: FormProps) {
  const [name, setName] = useState(calendar?.name ?? "");
  const [color, setColor] = useState<CalendarColor>(calendar?.color ?? "teal");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function run(work: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await work();
      if (result.ok) onDone();
      else setError(result.error);
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(() => saveCalendarAction(calendar?.id ?? null, { name, color }));
  }

  const alert = error && <p role="alert" className="text-sm text-now">{error}</p>;

  if (calendar && confirming) {
    return (
      <div className="grid gap-2 text-sm">
        <p role="status">
          ¿Eliminar <strong className="break-words">{calendar.name}</strong>? También se borrarán todos sus eventos, y no se puede deshacer.
        </p>
        {alert}
        <div className="flex gap-2">
          <button autoFocus className="btn" onClick={() => setConfirming(false)}>Cancelar</button>
          <button className="btn text-now" disabled={pending} onClick={() => run(() => deleteCalendarAction(calendar.id))}>
            Eliminar con sus eventos
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-2">
      <input autoFocus required maxLength={80} aria-label="Nombre del calendario" placeholder="Trabajo" className="field" value={name} onChange={(e) => setName(e.target.value)} />
      <select aria-label="Color" className="field" value={color} onChange={(e) => setColor(e.target.value as CalendarColor)}>
        {CALENDAR_COLORS.map((c) => (
          <option key={c} value={c}>{COLORS[c].label}</option>
        ))}
      </select>
      {alert}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={pending}>{calendar ? "Guardar" : "Añadir calendario"}</button>
        {calendar && <button type="button" className="btn" onClick={onDone}>Cancelar</button>}
        {canDelete && (
          <button type="button" className="btn ml-auto text-now" onClick={() => setConfirming(true)}>Eliminar</button>
        )}
      </div>
    </form>
  );
}
