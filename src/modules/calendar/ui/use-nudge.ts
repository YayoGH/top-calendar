import { useEffect, useRef, useState, type RefObject } from "react";
import { formatKey, toLocal } from "@/shared/time";
import type { EventWhen } from "../domain/event";
import { daySpan, shiftWhen, type Occurrence } from "../domain/recurrence";
import type { GridProps } from "./grid-props";

type Options = Pick<GridProps, "days" | "timezone" | "onMove"> & { container: RefObject<HTMLElement | null> };

/** Moves events with the keyboard. `announcement` tells screen readers where the event went. */
export function useNudge({ days, timezone, onMove, container }: Options) {
  const [announcement, setAnnouncement] = useState("");
  const moved = useRef<string | null>(null);

  // An event that changes day is drawn again in another column, which loses the focus.
  useEffect(() => {
    if (!moved.current) return;
    container.current?.querySelector<HTMLElement>(`[data-event="${moved.current}"]`)?.focus();
    moved.current = null;
  });

  function nudge(occurrence: Occurrence, dayShift: number, minutes: number) {
    if (dayShift === 0 && (minutes === 0 || occurrence.when.kind === "allDay")) return;
    const when = shiftWhen(occurrence.when, dayShift, minutes, timezone);
    const span = daySpan(when, timezone);
    // Out of the visible days the user could not see where it went.
    if (span.from > days[days.length - 1] || span.to < days[0]) return;
    // A series asks how far the change reaches before moving anything.
    if (!occurrence.event.recurrence) {
      moved.current = occurrence.event.id;
      setAnnouncement(describe(occurrence.event.title, when, timezone));
    }
    onMove(occurrence, when);
  }

  return { nudge, announcement };
}

function describe(title: string, when: EventWhen, timezone: string) {
  const day = formatKey(daySpan(when, timezone).from, { weekday: "long", day: "numeric", month: "long" });
  return `${title}: ${day}${when.kind === "timed" ? `, ${toLocal(when.startsAt, timezone).time}` : ""}`;
}
