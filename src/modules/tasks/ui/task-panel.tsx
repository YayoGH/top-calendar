"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { ActionResult } from "@/shared/errors";
import { formatKey, type DateKey } from "@/shared/time";
import { ReminderSelect } from "@/shared/ui/reminder-select";
import { completeTaskAction, deleteTaskAction, saveTaskAction } from "../actions";
import { sortTasks, type Task } from "../domain/task";

export function TaskPanel({ tasks, today }: { tasks: Task[]; today: DateKey }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <section className="grid gap-3">
      <h2 className="font-semibold">Tareas</h2>
      <TaskForm />
      {tasks.length === 0 && <p className="text-sm text-muted">Anota arriba lo primero que tengas pendiente.</p>}
      <ul className="grid gap-2">
        {sortTasks(tasks).map((task) => (
          <li key={task.id}>
            {editing === task.id ? (
              <TaskForm task={task} onDone={() => setEditing(null)} />
            ) : (
              <TaskRow task={task} today={today} onEdit={() => setEditing(task.id)} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function TaskRow({ task, today, onEdit }: { task: Task; today: DateKey; onEdit: () => void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const late = !task.completed && task.dueDate !== null && task.dueDate < today;
  return (
    <div className="flex items-start gap-2 text-sm">
      <input
        type="checkbox"
        className="mt-0.5"
        aria-label={`Completar ${task.title}`}
        checked={pending ? !task.completed : task.completed}
        disabled={pending}
        onChange={() =>
          startTransition(async () => {
            const result = await completeTaskAction(task.id, !task.completed);
            setError(result.ok ? undefined : result.error);
          })
        }
      />
      <button className="min-w-0 flex-1 text-left" onClick={onEdit}>
        <span className={`block break-words ${task.completed ? "text-muted line-through" : ""}`}>{task.title}</span>
        {task.dueDate && (
          <span className={`text-xs ${late ? "text-now" : "text-muted"}`}>
            {formatKey(task.dueDate, { day: "numeric", month: "short" })} {task.dueTime}
          </span>
        )}
        {error && <span role="alert" className="block text-xs text-now">{error}</span>}
      </button>
    </div>
  );
}

const EMPTY = { title: "", dueDate: "", dueTime: "", reminderMinutes: null as number | null };

function TaskForm({ task, onDone }: { task?: Task; onDone?: () => void }) {
  const [form, setForm] = useState(
    task ? { ...task, dueDate: task.dueDate ?? "", dueTime: task.dueTime ?? "" } : EMPTY,
  );
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const set = (change: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...change }));
  const expanded = Boolean(task) || form.title !== "";

  function run(work: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await work();
      setError(result.ok ? undefined : result.error);
      if (!result.ok) return;
      if (!task) setForm(EMPTY);
      onDone?.();
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(() =>
      saveTaskAction(task?.id ?? null, {
        title: form.title,
        dueDate: form.dueDate || null,
        dueTime: form.dueTime || null,
        reminderMinutes: form.dueTime ? form.reminderMinutes : null,
      }),
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-2">
      <input required maxLength={200} aria-label="Tarea" placeholder="Añadir una tarea" className="field" value={form.title} onChange={(e) => set({ title: e.target.value })} />
      {expanded && (
        <>
          <div className="grid grid-cols-[3fr_2fr] gap-2">
            <input type="date" aria-label="Fecha límite" className="field" value={form.dueDate} onChange={(e) => set({ dueDate: e.target.value, ...(e.target.value ? {} : { dueTime: "" }) })} />
            <input type="time" aria-label="Hora límite" className="field" disabled={!form.dueDate} value={form.dueTime} onChange={(e) => set({ dueTime: e.target.value })} />
          </div>
          {form.dueTime && <ReminderSelect value={form.reminderMinutes} onChange={(reminderMinutes) => set({ reminderMinutes })} />}
          {error && <p role="alert" className="text-sm text-now">{error}</p>}
          <div className="flex gap-2">
            <button className="btn-primary" disabled={pending}>{task ? "Guardar" : "Añadir tarea"}</button>
            {task && (
              <>
                <button type="button" className="btn" onClick={onDone}>Cancelar</button>
                <button type="button" className="btn ml-auto text-now" disabled={pending} onClick={() => run(() => deleteTaskAction(task.id))}>Eliminar</button>
              </>
            )}
          </div>
        </>
      )}
    </form>
  );
}
