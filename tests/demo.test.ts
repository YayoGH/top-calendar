import { expect, it, vi } from "vitest";
import type { CalendarRepository, EventRepository } from "@/modules/calendar/application/ports";
import { eventDraftSchema, type Calendar } from "@/modules/calendar/domain/event";
import { seedDemo } from "@/modules/demo/application/seed-demo";
import type { TaskRepository } from "@/modules/tasks/application/task-use-cases";
import { taskDraftSchema } from "@/modules/tasks/domain/task";

function fakeRepos() {
  const calendars: Calendar[] = [{ id: "11111111-1111-4111-8111-111111111111", name: "Personal", color: "cobalt" }];
  const createEvent = vi.fn();
  const createTask = vi.fn();
  return {
    createEvent,
    createTask,
    repos: {
      calendars: {
        list: async () => [...calendars],
        create: async (draft) => void calendars.push({ ...draft, id: "22222222-2222-4222-8222-222222222222" }),
        update: vi.fn(),
        delete: vi.fn(),
      } satisfies CalendarRepository,
      events: { create: createEvent } as unknown as EventRepository,
      tasks: { create: createTask } as unknown as TaskRepository,
    },
  };
}

it("fills a demo once, with valid data in the visitor's own date", async () => {
  const { repos, createEvent, createTask } = fakeRepos();
  // Already the 19th in Tokyo, still the 18th in UTC.
  const now = new Date("2026-12-18T20:00:00Z");
  await seedDemo(repos, "Asia/Tokyo", now);
  const events = createEvent.mock.calls.map(([draft]) => eventDraftSchema.parse(draft));
  const tasks = createTask.mock.calls.map(([draft]) => taskDraftSchema.parse(draft));
  expect(new Set(events.map((e) => e.calendarId)).size).toBe(2);
  expect(tasks[0].dueDate).toBe("2026-12-19");

  await seedDemo(repos, "Asia/Tokyo", now);
  expect(createEvent).toHaveBeenCalledTimes(events.length);
  expect(createTask).toHaveBeenCalledTimes(tasks.length);
});

it("rejects an unknown time zone before writing anything", async () => {
  const { repos, createEvent } = fakeRepos();
  await expect(seedDemo(repos, "Nowhere/City", new Date())).rejects.toThrow();
  expect(await repos.calendars.list()).toHaveLength(1);
  expect(createEvent).not.toHaveBeenCalled();
});
