import "server-only";
import { z } from "zod";
import type { Supabase } from "@/shared/supabase";
import type { TaskRepository } from "../application/task-use-cases";
import type { Task, TaskDraft } from "../domain/task";

const PAGE_SIZE = 1000;
const COMPLETED_SHOWN = 50;
const COLUMNS = "id,title,due_date,due_time,reminder_minutes,completed_at";

const rows = z.array(
  z
    .object({
      id: z.string(),
      title: z.string(),
      due_date: z.string().nullable(),
      due_time: z.string().nullable(),
      reminder_minutes: z.number().nullable(),
      completed_at: z.string().nullable(),
    })
    .transform(
      (row): Task => ({
        id: row.id,
        title: row.title,
        dueDate: row.due_date,
        dueTime: row.due_time?.slice(0, 5) ?? null,
        reminderMinutes: row.reminder_minutes,
        completed: row.completed_at !== null,
      }),
    ),
);

const toRow = (draft: TaskDraft) => ({
  title: draft.title,
  due_date: draft.dueDate,
  due_time: draft.dueTime,
  reminder_minutes: draft.reminderMinutes,
});

export function supabaseTaskRepository(db: Supabase): TaskRepository {
  return {
    async list() {
      const pending: Task[] = [];
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data } = await db
          .from("tasks")
          .select(COLUMNS)
          .is("completed_at", null)
          .order("id")
          .range(offset, offset + PAGE_SIZE - 1)
          .throwOnError();
        pending.push(...rows.parse(data));
        if (data.length < PAGE_SIZE) break;
      }
      const { data: completed } = await db
        .from("tasks")
        .select(COLUMNS)
        .not("completed_at", "is", null)
        .order("completed_at", { ascending: false })
        .limit(COMPLETED_SHOWN)
        .throwOnError();
      return [...pending, ...rows.parse(completed)];
    },
    async create(draft) {
      await db.from("tasks").insert(toRow(draft)).throwOnError();
    },
    async update(id, draft) {
      await db.from("tasks").update(toRow(draft)).eq("id", id).throwOnError();
    },
    async setCompleted(id, completed) {
      const completed_at = completed ? new Date().toISOString() : null;
      await db.from("tasks").update({ completed_at }).eq("id", id).throwOnError();
    },
    async delete(id) {
      await db.from("tasks").delete().eq("id", id).throwOnError();
    },
  };
}
