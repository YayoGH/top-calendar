import { describe, expect, it, vi } from "vitest";
import { deleteCalendar, saveCalendar } from "@/modules/calendar/application/calendar-use-cases";
import type { CalendarRepository } from "@/modules/calendar/application/ports";
import type { Calendar } from "@/modules/calendar/domain/event";

const PERSONAL: Calendar = { id: "11111111-1111-4111-8111-111111111111", name: "Personal", color: "cobalt" };
const WORK: Calendar = { id: "22222222-2222-4222-8222-222222222222", name: "Trabajo", color: "teal" };

const repoWith = (...calendars: Calendar[]) =>
  ({ list: vi.fn(async () => calendars), create: vi.fn(), update: vi.fn(), delete: vi.fn() }) satisfies CalendarRepository;

describe("calendar use cases", () => {
  it("creates without an id and updates with one", async () => {
    const repo = repoWith(PERSONAL);
    await saveCalendar(repo, null, { name: " Casa ", color: "rose" });
    expect(repo.create).toHaveBeenCalledWith({ name: "Casa", color: "rose" });
    await saveCalendar(repo, PERSONAL.id, { name: "Mío", color: "plum" });
    expect(repo.update).toHaveBeenCalledWith(PERSONAL.id, { name: "Mío", color: "plum" });
    await expect(saveCalendar(repo, PERSONAL.id, { name: " ", color: "plum" })).rejects.toThrow("Escribe un nombre");
  });

  it("deletes a calendar, but never the last one", async () => {
    const repo = repoWith(PERSONAL, WORK);
    await deleteCalendar(repo, WORK.id);
    expect(repo.delete).toHaveBeenCalledWith(WORK.id);

    const single = repoWith(PERSONAL);
    await expect(deleteCalendar(single, PERSONAL.id)).rejects.toThrow("único calendario");
    await expect(deleteCalendar(single, WORK.id)).rejects.toThrow("ya no existe");
    expect(single.delete).not.toHaveBeenCalled();
  });
});
