"use server";

import { requireUser } from "@/modules/auth/session";
import {
  supabaseCalendarRepository,
  supabaseEventRepository,
} from "@/modules/calendar/infrastructure/supabase-repositories";
import { supabaseTaskRepository } from "@/modules/tasks/infrastructure/supabase-task-repository";
import { runMutation } from "@/shared/action";
import { createSupabase } from "@/shared/supabase";
import { seedDemo } from "./application/seed-demo";

export async function seedDemoAction(timezone: string) {
  const user = await requireUser();
  if (!user.isDemo) return { ok: true as const };
  const db = await createSupabase();
  const repos = {
    calendars: supabaseCalendarRepository(db),
    events: supabaseEventRepository(db),
    tasks: supabaseTaskRepository(db),
  };
  return runMutation(() => seedDemo(repos, timezone, new Date()));
}
