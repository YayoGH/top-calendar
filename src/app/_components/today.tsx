"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import type { CalendarColor } from "@/modules/calendar/domain/event";
import { COLORS } from "@/modules/calendar/ui/colors";
import { minutesToTime } from "@/shared/time";

const DAY_START = 6 * 60;
const DAY_END = 24 * 60;
const HOURS = [8, 10, 12, 14, 16, 18, 20, 22];

type Sample = { title: string; start: number; end: number; lane: 0 | 1 | 2; color: CalendarColor };

const SAMPLES: Sample[] = [
  { title: "Correr", start: 7, end: 8, lane: 0, color: "teal" },
  { title: "Reunión de equipo", start: 9.5, end: 11, lane: 1, color: "cobalt" },
  { title: "Comida con Marta", start: 14, end: 15.5, lane: 2, color: "amber" },
  { title: "Preparar la entrega", start: 15.5, end: 18, lane: 1, color: "cobalt" },
  { title: "Dentista", start: 18.5, end: 19.5, lane: 0, color: "teal" },
  { title: "Cena en casa", start: 21, end: 22.5, lane: 2, color: "amber" },
];

const percent = (minutes: number) => `${((minutes - DAY_START) / (DAY_END - DAY_START)) * 100}%`;
const place = (vars: Record<`--${string}`, string>) => vars as CSSProperties;

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 5_000);
  return () => clearInterval(timer);
}

function minuteOfDay() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

/** Null on the server, which cannot know the visitor's time. */
const useMinuteOfDay = () => useSyncExternalStore(subscribe, minuteOfDay, () => null);

const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

function remaining(minute: number) {
  const left = 24 * 60 - minute;
  const hours = Math.floor(left / 60);
  const minutes = left % 60;
  const parts = [hours && count(hours, "hora"), minutes && count(minutes, "minuto")].filter(Boolean);
  const verb = parts.length === 1 && (hours || minutes) === 1 ? "queda" : "quedan";
  return `Te ${verb} ${parts.join(" y ")} de\u00a0hoy`;
}

export function TimeLeft() {
  const minute = useMinuteOfDay();
  return <>{minute === null ? "Mira todo lo que te queda de\u00a0hoy" : remaining(minute)}</>;
}

/** A sample day: top to bottom on narrow screens, left to right on wide ones. */
export function DayStrip() {
  const minute = useMinuteOfDay();
  const started = minute !== null && minute > DAY_START;
  return (
    <figure>
      <div className="relative h-[44rem] overflow-hidden border-y border-line bg-surface lg:h-72">
        {started && (
          <div className="elapsed absolute inset-x-0 top-0 h-(--now) lg:inset-y-0 lg:right-auto lg:h-auto lg:w-(--now)" style={place({ "--now": percent(minute) })} />
        )}
        {HOURS.map((hour) => (
          <div
            key={hour}
            className="absolute inset-x-0 top-(--at) border-t border-line pl-2 text-xs tabular-nums text-muted lg:inset-y-0 lg:right-auto lg:left-(--at) lg:border-t-0 lg:border-l lg:pt-2"
            style={place({ "--at": percent(hour * 60) })}
          >
            {minutesToTime(hour * 60)}
          </div>
        ))}
        <ul className="absolute inset-y-0 right-3 left-14 lg:inset-x-0 lg:top-10 lg:bottom-3">
          {SAMPLES.map(({ title, start, end, lane, color }) => (
            <li
              key={title}
              className={`absolute top-(--start) left-(--lane) h-(--size) w-[32%] overflow-hidden rounded border-l-[3px] px-1.5 py-1 text-xs leading-tight lg:top-(--lane) lg:left-(--start) lg:h-[31%] lg:w-(--size) ${COLORS[color].event}`}
              style={place({
                "--start": percent(start * 60),
                "--size": `${(((end - start) * 60) / (DAY_END - DAY_START)) * 100}%`,
                "--lane": `${lane * 34}%`,
              })}
            >
              <span className="block tabular-nums">{minutesToTime(start * 60)}</span>
              <span className="font-semibold">{title}</span>
            </li>
          ))}
        </ul>
        {started && (
          <div className="absolute inset-x-0 top-(--now) border-t-2 border-now lg:inset-y-0 lg:right-auto lg:left-(--now) lg:border-t-0 lg:border-l-2" style={place({ "--now": percent(minute) })} />
        )}
      </div>
      <figcaption className="px-5 pt-3 text-sm text-muted sm:px-10">
        Un día de ejemplo, a tu hora. Lo rayado ya pasó.
      </figcaption>
    </figure>
  );
}
