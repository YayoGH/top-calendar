import { z } from "zod";
import { isDateKey, type DateKey } from "@/shared/time";

export const taskDraftSchema = z
  .object({
    title: z.string().trim().min(1, "Escribe qué hay que hacer.").max(200),
    dueDate: z.custom<DateKey>(isDateKey, "La fecha no es válida.").nullable(),
    /** HH:mm in whatever zone the user is in. */
    dueTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "La hora no es válida.").nullable(),
    reminderMinutes: z.number().int().min(0).max(1440).nullable(),
  })
  .refine((t) => !t.dueTime || t.dueDate, "Elige también una fecha.")
  .refine((t) => t.reminderMinutes === null || t.dueTime, "Para avisarte hace falta una hora.");
export type TaskDraft = z.infer<typeof taskDraftSchema>;

export type Task = TaskDraft & { id: string; completed: boolean };

/** Pending first, then by due date; undated tasks go last in each group. */
export function sortTasks(tasks: Task[]): Task[] {
  const rank = (t: Task) => `${t.completed ? 1 : 0}${t.dueDate ?? "9999"}${t.dueTime ?? "99"}`;
  return [...tasks].sort((a, b) => rank(a).localeCompare(rank(b)));
}
