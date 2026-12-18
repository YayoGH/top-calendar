"use client";

import type { CSSProperties, DragEvent } from "react";
import { toLocal } from "@/shared/time";
import type { CalendarColor } from "../domain/event";
import type { Occurrence } from "../domain/recurrence";
import { COLORS } from "./colors";

type Props = {
  occurrence: Occurrence;
  color: CalendarColor;
  timezone: string;
  onOpen: (occurrence: Occurrence) => void;
  onGrab: (occurrence: Occurrence, e: DragEvent) => void;
  className?: string;
  style?: CSSProperties;
};

export function EventChip({ occurrence, color, timezone, onOpen, onGrab, className = "", style }: Props) {
  const { event, when } = occurrence;
  return (
    // A div, because Firefox does not let buttons be dragged.
    <div
      role="button"
      tabIndex={0}
      draggable
      style={style}
      className={`overflow-hidden rounded border-l-[3px] px-1.5 py-0.5 text-left text-xs leading-tight ${COLORS[color].event} ${className}`}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(occurrence);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        onOpen(occurrence);
      }}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", event.title);
        onGrab(occurrence, e);
      }}
    >
      {when.kind === "timed" && <span className="tabular-nums">{toLocal(when.startsAt, timezone).time} </span>}
      <span className="font-semibold">{event.title}</span>
    </div>
  );
}
