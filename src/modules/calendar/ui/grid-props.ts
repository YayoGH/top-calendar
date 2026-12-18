import type { ReactNode } from "react";
import type { DateKey } from "@/shared/time";
import type { CalendarColor, EventWhen } from "../domain/event";
import type { Occurrence } from "../domain/recurrence";

export type GridProps = {
  days: DateKey[];
  occurrences: Occurrence[];
  timezone: string;
  now: Date;
  colorOf: (calendarId: string) => CalendarColor;
  dayHref: (day: DateKey) => string;
  /** Content from other modules shown on a day, such as its tasks. */
  renderDayExtras: (day: DateKey) => ReactNode;
  onOpen: (occurrence: Occurrence) => void;
  onCreate: (day: DateKey, startMinute: number) => void;
  onMove: (occurrence: Occurrence, when: EventWhen) => void;
};
