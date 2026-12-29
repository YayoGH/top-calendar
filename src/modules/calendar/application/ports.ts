import type { DateKey } from "@/shared/time";
import type { Calendar, CalendarDraft, CalendarEvent, EventDraft } from "../domain/event";

export interface CalendarRepository {
  list(): Promise<Calendar[]>;
  create(draft: CalendarDraft): Promise<void>;
  update(id: string, draft: CalendarDraft): Promise<void>;
  /** Deletes its events too. */
  delete(id: string): Promise<void>;
}

export interface EventRepository {
  /** Events that may occur in the range; recurring ones are returned unexpanded. */
  listForRange(from: DateKey, to: DateKey): Promise<CalendarEvent[]>;
  find(id: string): Promise<CalendarEvent | null>;
  create(draft: EventDraft): Promise<void>;
  update(id: string, draft: EventDraft, excludedDates: DateKey[]): Promise<void>;
  delete(id: string): Promise<void>;
  excludeOccurrence(id: string, date: DateKey): Promise<void>;
  /** Must be atomic: the occurrence is never lost nor duplicated. */
  replaceOccurrence(id: string, date: DateKey, draft: EventDraft): Promise<void>;
}
