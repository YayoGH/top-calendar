"use server";

import { requireUser } from "@/modules/auth/session";
import { runMutation } from "@/shared/action";
import { createSupabase } from "@/shared/supabase";
import { createEvent, deleteEvent, editEvent, type EventTarget } from "./application/event-use-cases";
import { calendarDraftSchema, type CalendarDraft, type EventDraft } from "./domain/event";
import { supabaseCalendarRepository, supabaseEventRepository } from "./infrastructure/supabase-repositories";

async function events() {
  await requireUser();
  return supabaseEventRepository(await createSupabase());
}

export async function createEventAction(draft: EventDraft) {
  const repo = await events();
  return runMutation(() => createEvent(repo, draft));
}

export async function editEventAction(target: EventTarget, draft: EventDraft) {
  const repo = await events();
  return runMutation(() => editEvent(repo, target, draft));
}

export async function deleteEventAction(target: EventTarget) {
  const repo = await events();
  return runMutation(() => deleteEvent(repo, target));
}

export async function createCalendarAction(draft: CalendarDraft) {
  await requireUser();
  const repo = supabaseCalendarRepository(await createSupabase());
  return runMutation(async () => repo.create(calendarDraftSchema.parse(draft)));
}
