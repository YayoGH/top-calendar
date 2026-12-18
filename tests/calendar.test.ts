import { describe, expect, it, vi } from "vitest";
import { createEvent, deleteEvent, editEvent } from "@/modules/calendar/application/event-use-cases";
import type { EventRepository } from "@/modules/calendar/application/ports";
import { layoutDay } from "@/modules/calendar/domain/day-layout";
import type { CalendarEvent, EventDraft } from "@/modules/calendar/domain/event";
import { expandOccurrences } from "@/modules/calendar/domain/recurrence";
import { fromLocal, toLocal } from "@/shared/time";

const NY = "America/New_York";
const ID = "11111111-1111-4111-8111-111111111111";

function timed(date: string, start: string, end: string, endDate = date): EventDraft["when"] {
  return {
    kind: "timed",
    startsAt: fromLocal(date, start, NY).toISOString(),
    endsAt: fromLocal(endDate, end, NY).toISOString(),
    timezone: NY,
  };
}
const draft = (over: Partial<EventDraft> = {}): EventDraft => ({
  calendarId: ID,
  title: "Clase",
  description: "",
  location: "",
  when: timed("2026-03-02", "09:00", "10:00"),
  recurrence: null,
  reminderMinutes: null,
  ...over,
});
const event = (over: Partial<CalendarEvent> = {}): CalendarEvent => ({
  ...draft(),
  id: ID,
  excludedDates: [],
  ...over,
});
const weekly = { freq: "WEEKLY", interval: 1, until: null } as const;

describe("recurrence", () => {
  it("keeps the wall-clock time across a daylight saving change", () => {
    const found = expandOccurrences([event({ recurrence: weekly })], "2026-03-01", "2026-03-15", NY);
    expect(found.map((o) => o.date)).toEqual(["2026-03-02", "2026-03-09"]);
    for (const { when } of found) {
      if (when.kind !== "timed") throw new Error("expected a timed occurrence");
      expect(toLocal(when.startsAt, NY).time).toBe("09:00");
    }
  });

  it("includes the until date and skips excluded dates", () => {
    const series = event({
      recurrence: { freq: "DAILY", interval: 1, until: "2026-03-05" },
      excludedDates: ["2026-03-03"],
    });
    const dates = expandOccurrences([series], "2026-03-01", "2026-03-31", NY).map((o) => o.date);
    expect(dates).toEqual(["2026-03-02", "2026-03-04", "2026-03-05"]);
  });

  it("skips months without the 31st", () => {
    const series = event({
      when: { kind: "allDay", startDate: "2026-01-31", endDate: "2026-01-31" },
      recurrence: { freq: "MONTHLY", interval: 1, until: null },
    });
    const dates = expandOccurrences([series], "2026-01-01", "2026-05-31", NY).map((o) => o.date);
    expect(dates).toEqual(["2026-01-31", "2026-03-31", "2026-05-31"]);
  });

  it("finds an occurrence that falls on another date for the viewer", () => {
    const late = event({ when: timed("2026-03-02", "22:00", "23:00"), recurrence: weekly });
    const found = expandOccurrences([late], "2026-03-10", "2026-03-10", "Europe/Madrid");
    expect(found.map((o) => o.date)).toEqual(["2026-03-09"]);
  });
});

describe("day layout", () => {
  const at = (id: string, when: EventDraft["when"]) => event({ id, when });
  const blocks = (events: CalendarEvent[], day: string) =>
    layoutDay(expandOccurrences(events, day, day, NY), day, NY);

  it("splits the width only between overlapping events", () => {
    const result = blocks(
      [
        at("a", timed("2026-03-02", "09:00", "11:00")),
        at("b", timed("2026-03-02", "10:00", "12:00")),
        at("c", timed("2026-03-02", "13:00", "14:00")),
      ],
      "2026-03-02",
    );
    expect(result.map((b) => [b.column, b.columns])).toEqual([[0, 2], [1, 2], [0, 1]]);
  });

  it("splits an event at midnight", () => {
    const party = [at("a", timed("2026-03-02", "22:00", "02:00", "2026-03-03"))];
    expect(blocks(party, "2026-03-02")[0]).toMatchObject({ startMinute: 1320, endMinute: 1440 });
    expect(blocks(party, "2026-03-03")[0]).toMatchObject({ startMinute: 0, endMinute: 120 });
  });
});

describe("event use cases", () => {
  const repoWith = (stored: CalendarEvent | null) =>
    ({
      listForRange: vi.fn(),
      find: vi.fn(async () => stored),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      excludeOccurrence: vi.fn(),
      replaceOccurrence: vi.fn(),
    }) satisfies EventRepository;
  const series = event({ recurrence: weekly, excludedDates: ["2026-03-09"] });

  it("replaces a single occurrence without touching the series", async () => {
    const repo = repoWith(series);
    const change = draft({ when: timed("2026-03-17", "11:00", "12:00"), recurrence: weekly });
    await editEvent(repo, { id: ID, date: "2026-03-16", scope: "occurrence" }, change);
    expect(repo.replaceOccurrence).toHaveBeenCalledWith(ID, "2026-03-16", { ...change, recurrence: null });
    expect(repo.update).not.toHaveBeenCalled();
  });

  it("shifts the whole series, and its exclusions, when one occurrence moves", async () => {
    const repo = repoWith(series);
    const change = draft({ when: timed("2026-03-17", "11:00", "12:30"), recurrence: weekly });
    await editEvent(repo, { id: ID, date: "2026-03-16", scope: "series" }, change);
    expect(repo.update).toHaveBeenCalledWith(
      ID,
      { ...change, when: timed("2026-03-03", "11:00", "12:30") },
      ["2026-03-10"],
    );
  });

  it("deletes one occurrence or the whole series", async () => {
    const repo = repoWith(series);
    await deleteEvent(repo, { id: ID, date: "2026-03-16", scope: "occurrence" });
    expect(repo.excludeOccurrence).toHaveBeenCalledWith(ID, "2026-03-16");
    expect(repo.delete).not.toHaveBeenCalled();
    await deleteEvent(repo, { id: ID, date: "2026-03-16", scope: "series" });
    expect(repo.delete).toHaveBeenCalledWith(ID);
  });

  it("rejects events that could never be seen", async () => {
    const repo = repoWith(null);
    await expect(createEvent(repo, draft({ when: timed("2026-03-02", "10:00", "09:00") }))).rejects.toThrow();
    await expect(
      createEvent(repo, draft({ recurrence: { ...weekly, until: "2026-03-01" } })),
    ).rejects.toThrow("termina antes");
    expect(repo.create).not.toHaveBeenCalled();
  });
});
