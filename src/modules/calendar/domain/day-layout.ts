import { toLocal, type DateKey } from "@/shared/time";
import { daySpan, type Occurrence } from "./recurrence";

export type Block = {
  occurrence: Occurrence;
  startMinute: number;
  endMinute: number;
  column: number;
  columns: number;
};

const MIN_MINUTES = 25;

/** Places one day's timed occurrences, splitting the width between those that overlap. */
export function layoutDay(occurrences: Occurrence[], day: DateKey, timezone: string): Block[] {
  const blocks = occurrences
    .flatMap((occurrence): Block[] => {
      const { when } = occurrence;
      if (when.kind !== "timed") return [];
      const span = daySpan(when, timezone);
      if (day < span.from || day > span.to) return [];
      const end = toLocal(when.endsAt, timezone);
      const startMinute = span.from === day ? toLocal(when.startsAt, timezone).minutes : 0;
      const rawEnd = end.date === day ? end.minutes : 1440;
      const endMinute = Math.min(1440, Math.max(rawEnd, startMinute + MIN_MINUTES));
      return [{ occurrence, startMinute, endMinute, column: 0, columns: 1 }];
    })
    .sort((a, b) => a.startMinute - b.startMinute || b.endMinute - a.endMinute);

  let group: Block[] = [];
  let groupEnd = -1;
  const closeGroup = () => {
    const columns = Math.max(0, ...group.map((b) => b.column)) + 1;
    group.forEach((b) => (b.columns = columns));
  };
  for (const block of blocks) {
    if (block.startMinute >= groupEnd) {
      closeGroup();
      group = [];
    }
    const busy = new Set(group.filter((b) => b.endMinute > block.startMinute).map((b) => b.column));
    while (busy.has(block.column)) block.column++;
    group.push(block);
    groupEnd = Math.max(groupEnd, block.endMinute);
  }
  closeGroup();
  return blocks;
}
