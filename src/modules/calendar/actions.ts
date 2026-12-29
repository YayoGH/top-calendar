"use server";

import { requireUser } from "@/modules/auth/session";
import { runMutation } from "@/shared/action";
import { createSupabase } from "@/shared/supabase";
import { deleteCalendar, saveCalendar } from "./application/calendar-use-cases";
import { createEvent, deleteEvent, editEvent, type EventTarget } from "./application/event-use-cases";
import type { CalendarDraft, EventDraft } from "./domain/event";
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

async function calendars() {
  await requireUser();
  return supabaseCalendarRepository(await createSupabase());
}

export async function saveCalendarAction(id: string | null, draft: CalendarDraft) {
  const repo = await calendars();
  return runMutation(() => saveCalendar(repo, id, draft));
}

export async function deleteCalendarAction(id: string) {
  const repo = await calendars();
  return runMutation(() => deleteCalendar(repo, id));
}
