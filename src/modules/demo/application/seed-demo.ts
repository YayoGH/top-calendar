import { z } from "zod";
import type { CalendarRepository, EventRepository } from "@/modules/calendar/application/ports";
import type { TaskRepository } from "@/modules/tasks/application/task-use-cases";
import { isTimezone, toLocal } from "@/shared/time";
import { sampleData } from "../domain/sample-data";

type Repositories = { calendars: CalendarRepository; events: EventRepository; tasks: TaskRepository };

const WORK = { name: "Trabajo", color: "teal" } as const;

/** Fills a new demo. A demo that already has its second calendar is left as the visitor has it. */
export async function seedDemo(repos: Repositories, timezoneInput: unknown, now: Date) {
  const timezone = z.string().refine(isTimezone).parse(timezoneInput);
  const [personal, ...others] = await repos.calendars.list();
  if (!personal) throw new Error("The demo account has no calendar");
  if (others.length > 0) return;

  await repos.calendars.create(WORK);
  const work = (await repos.calendars.list()).find((c) => c.id !== personal.id);
  if (!work) throw new Error("The demo calendar was not created");

  const sample = sampleData(toLocal(now, timezone).date, timezone, { personal: personal.id, work: work.id });
  await Promise.all([
    ...sample.events.map((draft) => repos.events.create(draft)),
    ...sample.tasks.map((draft) => repos.tasks.create(draft)),
  ]);
}
