"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { toLocal } from "@/shared/time";
import type { CalendarColor } from "../domain/event";
import type { Occurrence } from "../domain/recurrence";
import { COLORS } from "./colors";
import { holdScrollWhileDragging, startDrag, type Drop } from "./drag";

type Props = {
  occurrence: Occurrence;
  color: CalendarColor;
  timezone: string;
  onOpen: (occurrence: Occurrence) => void;
  onDrop: (drop: Drop) => void;
  /** Shift and an arrow key: one step right or left, or one down or up. */
  onNudge: (right: number, down: number) => void;
  className?: string;
  style?: CSSProperties;
};

const ARROWS: Record<string, [right: number, down: number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function EventChip({ occurrence, color, timezone, onOpen, onDrop, onNudge, className = "", style }: Props) {
  const { event, when } = occurrence;
  const chip = useRef<HTMLButtonElement>(null);
  useEffect(() => chip.current ? holdScrollWhileDragging(chip.current) : undefined, []);

  function onKeyDown(e: KeyboardEvent) {
    const arrow = ARROWS[e.key];
    if (!arrow || !e.shiftKey) return;
    e.preventDefault();
    onNudge(...arrow);
  }

  return (
    <button
      ref={chip}
      type="button"
      data-event={event.id}
      aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
      style={style}
      className={`flex select-none overflow-hidden rounded border-l-[3px] px-1.5 py-0.5 text-left text-xs leading-tight [-webkit-touch-callout:none] ${COLORS[color].event} ${className}`}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(occurrence);
      }}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => startDrag(e, onDrop)}
    >
      <span className="min-w-0">
        {when.kind === "timed" && <span className="tabular-nums">{toLocal(when.startsAt, timezone).time} </span>}
        <span className="font-semibold">{event.title}</span>
      </span>
    </button>
  );
}
