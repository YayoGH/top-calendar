import type { Metadata } from "next";
import { currentNickname, requireUser } from "@/modules/auth/session";
import {
  supabaseCalendarRepository,
  supabaseEventRepository,
} from "@/modules/calendar/infrastructure/supabase-repositories";
import { supabaseTaskRepository } from "@/modules/tasks/infrastructure/supabase-task-repository";
import { createSupabase } from "@/shared/supabase";
import { addDays, isDateKey, startOfMonth, utcToKey } from "@/shared/time";
import { ALERT_DAYS_AHEAD } from "./_components/alerts";
import { Workspace, type View } from "./_components/workspace";

const VIEWS: View[] = ["month", "week", "day"];

export const metadata: Metadata = { title: "Calendario" };

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const user = await requireUser();
  const params = await searchParams;
  const view = VIEWS.find((v) => v === params.view) ?? "week";
  const date = isDateKey(params.date) ? params.date : null;

  // The server cannot know the visitor's date. Without one in the URL, load a month on
  // each side so the range is right whichever day it is for them.
  const today = utcToKey(new Date());
  const anchor = date ?? today;
  const margin = date ? 0 : 1;
  const from = addDays(startOfMonth(anchor, -margin), -14);
  const to = addDays(startOfMonth(anchor, 1 + margin), 14);

  const db = await createSupabase();
  const events = supabaseEventRepository(db);
  const [nickname, calendars, visible, upcoming, tasks] = await Promise.all([
    user.isDemo ? "" : currentNickname(),
    supabaseCalendarRepository(db).list(),
    events.listForRange(from, to),
    events.listForRange(addDays(today, -2), addDays(today, ALERT_DAYS_AHEAD + 1)),
    supabaseTaskRepository(db).list(),
  ]);

  return (
    <Workspace userName={nickname || user.email} isDemo={user.isDemo} view={view} date={date} calendars={calendars} events={visible} upcoming={upcoming} tasks={tasks} />
  );
}
