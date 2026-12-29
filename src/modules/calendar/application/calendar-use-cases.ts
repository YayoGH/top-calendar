import { z } from "zod";
import { AppError } from "@/shared/errors";
import { calendarDraftSchema } from "../domain/event";
import type { CalendarRepository } from "./ports";

const idSchema = z.uuid();

/** Creates a calendar when `id` is null. */
export async function saveCalendar(repo: CalendarRepository, id: unknown, input: unknown) {
  const draft = calendarDraftSchema.parse(input);
  if (id === null) await repo.create(draft);
  else await repo.update(idSchema.parse(id), draft);
}

/** Its events go with it. One calendar always remains, because every event needs one. */
export async function deleteCalendar(repo: CalendarRepository, input: unknown) {
  const id = idSchema.parse(input);
  const calendars = await repo.list();
  if (!calendars.some((c) => c.id === id)) throw new AppError("Este calendario ya no existe.");
  if (calendars.length === 1) throw new AppError("No puedes eliminar tu único calendario.");
  await repo.delete(id);
}
