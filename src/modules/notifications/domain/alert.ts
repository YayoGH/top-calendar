export type Alert = {
  /** Stable per occurrence and time, so rescheduling an item alerts again. */
  key: string;
  title: string;
  body: string;
  fireAt: number;
};

/** An alert missed by more than this (closed tab, sleeping laptop) is no longer useful. */
export const GRACE_MS = 10 * 60_000;

export const dueAlerts = (alerts: Alert[], now: number, delivered: ReadonlySet<string>) =>
  alerts.filter((a) => a.fireAt <= now && now - a.fireAt <= GRACE_MS && !delivered.has(a.key));
