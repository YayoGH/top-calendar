"use client";

import Link from "next/link";
import { useEffect, useRef, type MouseEvent } from "react";
import { diffDays, formatKey, minutesToTime, toLocal, type DateKey } from "@/shared/time";
import { layoutDay } from "../domain/day-layout";
import { daySpan, shiftWhen, type Occurrence } from "../domain/recurrence";
import { EventChip } from "./event-chip";
import type { GridProps } from "./grid-props";

const HOUR_PX = 52;
const SNAP_MINUTES = 15;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const px = (minutes: number) => (minutes / 60) * HOUR_PX;

function minuteAt(e: MouseEvent<HTMLElement>) {
  const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
  return Math.min(1439, Math.max(0, (y / HOUR_PX) * 60));
}

/** Week and day views. */
export function TimeGrid(props: GridProps) {
  const { days, occurrences, timezone, now, colorOf, dayHref, renderDayExtras, onOpen, onCreate, onMove } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const grabbed = useRef<{ occurrence: Occurrence; day: DateKey; minute: number } | null>(null);
  const today = toLocal(now, timezone);

  useEffect(() => {
    scroller.current?.scrollTo({ top: px(7 * 60) });
  }, []);

  function drop(day: DateKey, minute: number | null) {
    const from = grabbed.current;
    grabbed.current = null;
    if (!from) return;
    // Timed events have no place in the all-day row.
    if (minute === null && from.occurrence.when.kind === "timed") return;
    const minutes = Math.round(((minute ?? 0) - from.minute) / SNAP_MINUTES) * SNAP_MINUTES;
    const dayShift = diffDays(day, from.day);
    if (dayShift === 0 && (minutes === 0 || from.occurrence.when.kind === "allDay")) return;
    onMove(from.occurrence, shiftWhen(from.occurrence.when, dayShift, minutes, timezone));
  }

  const columns = { gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(6rem, 1fr))` };
  return (
    <div ref={scroller} className="h-full overflow-auto rounded-lg border border-line bg-surface">
      <div className="sticky top-0 z-20 grid min-w-max border-b border-line bg-surface md:min-w-0" style={columns}>
        <div />
        {days.map((day) => (
          <div
            key={day}
            className="min-w-0 border-l border-line p-1.5"
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => drop(day, null)}
          >
            <Link
              href={dayHref(day)}
              aria-current={day === today.date ? "date" : undefined}
              className={`flex items-baseline gap-1.5 ${day === today.date ? "text-now" : ""}`}
            >
              <span className="text-2xl font-bold tabular-nums">{formatKey(day, { day: "numeric" })}</span>
              <span className="text-sm">{formatKey(day, { weekday: "short" })}</span>
            </Link>
            <div className="mt-1 grid gap-0.5">
              {occurrences
                .filter(({ when }) => when.kind === "allDay" && when.startDate <= day && when.endDate >= day)
                .map((o) => (
                  <EventChip
                    key={o.key}
                    occurrence={o}
                    color={colorOf(o.event.calendarId)}
                    timezone={timezone}
                    onOpen={onOpen}
                    onGrab={() => (grabbed.current = { occurrence: o, day, minute: 0 })}
                  />
                ))}
              {renderDayExtras(day)}
            </div>
          </div>
        ))}
      </div>

      <div className="grid min-w-max md:min-w-0" style={columns}>
        <div className="relative" style={{ height: px(1440) }}>
          {HOURS.slice(1).map((hour) => (
            <span key={hour} className="absolute right-2 -translate-y-1/2 text-xs tabular-nums text-muted" style={{ top: px(hour * 60) }}>
              {minutesToTime(hour * 60)}
            </span>
          ))}
        </div>
        {days.map((day) => (
          <div
            key={day}
            data-day={day}
            className="relative border-l border-line"
            style={{ height: px(1440) }}
            onClick={(e) => onCreate(day, Math.floor(minuteAt(e) / 30) * 30)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => drop(day, minuteAt(e))}
          >
            {day <= today.date && (
              <div className="elapsed absolute inset-x-0 top-0" style={{ height: day < today.date ? "100%" : px(today.minutes) }} />
            )}
            {HOURS.slice(1).map((hour) => (
              <div key={hour} className="absolute inset-x-0 border-t border-line" style={{ top: px(hour * 60) }} />
            ))}
            {layoutDay(occurrences, day, timezone).map(({ occurrence: o, ...block }) => (
              <EventChip
                key={o.key}
                occurrence={o}
                color={colorOf(o.event.calendarId)}
                timezone={timezone}
                onOpen={onOpen}
                onGrab={(_, e) => {
                  const inside = e.clientY - e.currentTarget.getBoundingClientRect().top;
                  grabbed.current = { occurrence: o, day, minute: block.startMinute + (inside / HOUR_PX) * 60 };
                }}
                className="absolute"
                style={{
                  top: px(block.startMinute),
                  height: px(block.endMinute - block.startMinute) - 1,
                  left: `${(block.column / block.columns) * 100}%`,
                  width: `calc(${100 / block.columns}% - 4px)`,
                }}
              />
            ))}
            {day === today.date && (
              <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-now" style={{ top: px(today.minutes) }} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const MONTH_CELL_LIMIT = 3;

export function MonthGrid(props: GridProps & { month: string }) {
  const { days, occurrences, timezone, now, month, colorOf, dayHref, renderDayExtras, onOpen, onCreate, onMove } = props;
  const grabbed = useRef<{ occurrence: Occurrence; day: DateKey } | null>(null);
  const today = toLocal(now, timezone).date;
  const startOf = (o: Occurrence) => (o.when.kind === "timed" ? o.when.startsAt : "");

  return (
    <div className="h-full overflow-auto rounded-lg border border-line bg-surface">
      <div className="grid min-h-full min-w-[42rem] grid-cols-7 grid-rows-[auto_repeat(6,minmax(6.5rem,1fr))]">
        {days.slice(0, 7).map((day) => (
          <div key={day} className="border-b border-line px-2 py-1 text-sm text-muted">
            {formatKey(day, { weekday: "short" })}
          </div>
        ))}
        {days.map((day) => {
          const found = occurrences
            .filter(({ when }) => {
              const span = daySpan(when, timezone);
              return span.from <= day && span.to >= day;
            })
            .sort((a, b) => startOf(a).localeCompare(startOf(b)));
          const hidden = found.length - MONTH_CELL_LIMIT;
          return (
            <div
              key={day}
              data-day={day}
              className={`min-w-0 border-b border-r border-line p-1 ${day < today ? "elapsed" : ""} ${day.startsWith(month) ? "" : "text-muted"}`}
              onClick={() => onCreate(day, 9 * 60)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                const from = grabbed.current;
                grabbed.current = null;
                if (from && from.day !== day) {
                  onMove(from.occurrence, shiftWhen(from.occurrence.when, diffDays(day, from.day), 0, timezone));
                }
              }}
            >
              <Link
                href={dayHref(day)}
                onClick={(e) => e.stopPropagation()}
                aria-label={formatKey(day, { day: "numeric", month: "long" })}
                aria-current={day === today ? "date" : undefined}
                className={`inline-block px-1 font-bold tabular-nums ${day === today ? "text-now" : ""}`}
              >
                {formatKey(day, { day: "numeric" })}
              </Link>
              <div className="grid gap-0.5">
                {found.slice(0, MONTH_CELL_LIMIT).map((o) => (
                  <EventChip
                    key={o.key}
                    occurrence={o}
                    color={colorOf(o.event.calendarId)}
                    timezone={timezone}
                    onOpen={onOpen}
                    onGrab={() => (grabbed.current = { occurrence: o, day })}
                    className="truncate"
                  />
                ))}
                {hidden > 0 && (
                  <Link href={dayHref(day)} onClick={(e) => e.stopPropagation()} className="px-1 text-xs underline">
                    {hidden} más
                  </Link>
                )}
                {renderDayExtras(day)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
