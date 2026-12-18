import { z } from "zod";
import { AppError } from "@/shared/errors";
import { isDateKey, type DateKey } from "@/shared/time";
import { eventDraftSchema, type EventDraft } from "../domain/event";
import { applyToSeries, endsBeforeItStarts } from "../domain/recurrence";
import type { EventRepository } from "./ports";

const targetSchema = z.object({
  id: z.uuid(),
  date: z.custom<DateKey>(isDateKey),
  scope: z.enum(["occurrence", "series"]),
});
/** Which occurrence the user acted on, and how far the change reaches. */
export type EventTarget = z.infer<typeof targetSchema>;

async function load(repo: EventRepository, id: string) {
  const event = await repo.find(id);
  if (!event) throw new AppError("Este evento ya no existe.");
  return event;
}

function assertVisible(draft: EventDraft) {
  if (endsBeforeItStarts(draft)) {
    throw new AppError("La repetición termina antes de que empiece el evento.");
  }
}

export async function createEvent(repo: EventRepository, input: unknown) {
  const draft = eventDraftSchema.parse(input);
  assertVisible(draft);
  await repo.create(draft);
}

export async function editEvent(repo: EventRepository, target: unknown, input: unknown) {
  const { id, date, scope } = targetSchema.parse(target);
  const draft = eventDraftSchema.parse(input);
  const event = await load(repo, id);

  if (event.recurrence && scope === "occurrence") {
    return repo.replaceOccurrence(id, date, { ...draft, recurrence: null });
  }
  const next = event.recurrence ? applyToSeries(event, date, draft) : { draft, excludedDates: [] };
  assertVisible(next.draft);
  await repo.update(id, next.draft, next.draft.recurrence ? next.excludedDates : []);
}

export async function deleteEvent(repo: EventRepository, target: unknown) {
  const { id, date, scope } = targetSchema.parse(target);
  const event = await load(repo, id);
  if (event.recurrence && scope === "occurrence") return repo.excludeOccurrence(id, date);
  await repo.delete(id);
}
