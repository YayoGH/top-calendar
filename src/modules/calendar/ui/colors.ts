import type { CalendarColor } from "../domain/event";

export const COLORS: Record<CalendarColor, { label: string; dot: string; event: string }> = {
  cobalt: { label: "Cobalto", dot: "bg-[#2748c8]", event: "bg-[#dfe6ff] text-[#1a3193] border-[#2748c8]" },
  teal: { label: "Turquesa", dot: "bg-[#0b7a75]", event: "bg-[#d3f0ec] text-[#07524e] border-[#0b7a75]" },
  plum: { label: "Ciruela", dot: "bg-[#7d3c98]", event: "bg-[#f0dff6] text-[#5a2870] border-[#7d3c98]" },
  amber: { label: "Ámbar", dot: "bg-[#b86e00]", event: "bg-[#ffe9c2] text-[#6e4200] border-[#b86e00]" },
  rose: { label: "Rosa", dot: "bg-[#c2325b]", event: "bg-[#ffdfe7] text-[#8a1d3d] border-[#c2325b]" },
};
