import type { PointerEvent } from "react";

const LONG_PRESS_MS = 350;
const MOUSE_SLACK = 4;
const TOUCH_SLACK = 10;
const EDGE = 40;
const SCROLL_STEP = 10;

export type Drop = {
  /** The day (`data-day`) or all-day cell (`data-all-day`) under the pointer. */
  target: HTMLElement;
  clientY: number;
  /** How far below its top edge the element was held. */
  heldAt: number;
};

let dragging = false;

/**
 * Touch scrolling can only be stopped by a listener that was there before the finger came down.
 * Returns the function that removes it.
 */
export function holdScrollWhileDragging(element: HTMLElement) {
  const hold = (e: TouchEvent) => dragging && e.preventDefault();
  element.addEventListener("touchmove", hold, { passive: false });
  return () => element.removeEventListener("touchmove", hold);
}

/**
 * Drags an element with the mouse, a pen or a finger. A finger has to rest on it first, so that
 * swiping over the element still scrolls. The native drag and drop is not reliable on phones.
 */
export function startDrag(down: PointerEvent<HTMLElement>, onDrop: (drop: Drop) => void) {
  if (!down.isPrimary || down.button !== 0 || dragging) return;
  const element = down.currentTarget;
  const scroller = element.closest<HTMLElement>("[data-scroller]");
  const touch = down.pointerType === "touch";
  const heldAt = down.clientY - element.getBoundingClientRect().top;
  const origin = { x: down.clientX, y: down.clientY, left: scroller?.scrollLeft ?? 0, top: scroller?.scrollTop ?? 0 };
  let pointer = { x: down.clientX, y: down.clientY };
  let active = false;
  let cancelled = false;
  let frame = 0;

  const listeners = new AbortController();
  const on = { signal: listeners.signal };
  const longPress = touch ? setTimeout(activate, LONG_PRESS_MS) : undefined;

  function activate() {
    active = dragging = true;
    element.style.zIndex = "30";
    element.style.opacity = "0.85";
    frame = requestAnimationFrame(follow);
  }

  /** Keeps the element under the pointer and scrolls when it gets close to an edge. */
  function follow() {
    if (scroller) {
      const box = scroller.getBoundingClientRect();
      const towards = (at: number, start: number, end: number) =>
        at < start + EDGE ? -SCROLL_STEP : at > end - EDGE ? SCROLL_STEP : 0;
      scroller.scrollBy(towards(pointer.x, box.left, box.right), towards(pointer.y, box.top, box.bottom));
    }
    const x = pointer.x - origin.x + (scroller?.scrollLeft ?? 0) - origin.left;
    const y = pointer.y - origin.y + (scroller?.scrollTop ?? 0) - origin.top;
    element.style.transform = `translate(${x}px, ${y}px)`;
    frame = requestAnimationFrame(follow);
  }

  function putBack() {
    cancelAnimationFrame(frame);
    element.style.transform = element.style.zIndex = element.style.opacity = "";
  }

  function finish() {
    clearTimeout(longPress);
    listeners.abort();
    dragging = false;
    putBack();
  }

  window.addEventListener("pointermove", (e) => {
    if (e.pointerId !== down.pointerId) return;
    pointer = { x: e.clientX, y: e.clientY };
    if (active) return;
    const distance = Math.hypot(pointer.x - origin.x, pointer.y - origin.y);
    if (touch && distance > TOUCH_SLACK) finish();
    if (!touch && distance > MOUSE_SLACK) activate();
  }, on);
  window.addEventListener("pointerup", (e) => {
    if (e.pointerId !== down.pointerId) return;
    const dropped = active;
    finish();
    if (!dropped) return;
    // The click that follows would open the event or create another one.
    const swallow = (click: Event) => click.stopPropagation();
    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 50);
    if (cancelled) return;
    const target = document
      .elementsFromPoint(e.clientX, e.clientY)
      .find((el): el is HTMLElement => el instanceof HTMLElement && Boolean(el.dataset.day ?? el.dataset.allDay));
    if (target) onDrop({ target, clientY: e.clientY, heldAt });
  }, on);
  window.addEventListener("pointercancel", finish, on);
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !active) return;
    // The listeners stay until the button is released, whose click has to be ignored.
    cancelled = true;
    putBack();
  }, on);
  // On Android a long press also asks for the context menu.
  window.addEventListener("contextmenu", (e) => touch && e.preventDefault(), on);
}
