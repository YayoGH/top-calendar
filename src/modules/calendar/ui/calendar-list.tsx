"use client";

import { useState, useTransition, type FormEvent } from "react";
import { createCalendarAction } from "../actions";
import { CALENDAR_COLORS, type Calendar, type CalendarColor } from "../domain/event";
import { COLORS } from "./colors";

type Props = { calendars: Calendar[]; hidden: ReadonlySet<string>; onToggle: (id: string) => void };

export function CalendarList({ calendars, hidden, onToggle }: Props) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<CalendarColor>("teal");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await createCalendarAction({ name, color });
      setError(result.ok ? undefined : result.error);
      if (!result.ok) return;
      setName("");
      setAdding(false);
    });
  }

  return (
    <section className="grid gap-2">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Calendarios</h2>
        <button className="text-sm text-accent underline" onClick={() => setAdding(!adding)}>
          {adding ? "Cancelar" : "Añadir"}
        </button>
      </div>
      {adding && (
        <form onSubmit={submit} className="grid gap-2">
          <input autoFocus required maxLength={80} aria-label="Nombre del calendario" placeholder="Trabajo" className="field" value={name} onChange={(e) => setName(e.target.value)} />
          <select aria-label="Color" className="field" value={color} onChange={(e) => setColor(e.target.value as CalendarColor)}>
            {CALENDAR_COLORS.map((c) => (
              <option key={c} value={c}>{COLORS[c].label}</option>
            ))}
          </select>
          {error && <p role="alert" className="text-sm text-now">{error}</p>}
          <button className="btn-primary" disabled={pending}>Añadir calendario</button>
        </form>
      )}
      {calendars.map((c) => (
        <label key={c.id} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!hidden.has(c.id)} onChange={() => onToggle(c.id)} />
          <span className={`size-3 rounded-sm ${COLORS[c.color].dot}`} />
          <span className="truncate">{c.name}</span>
        </label>
      ))}
    </section>
  );
}
