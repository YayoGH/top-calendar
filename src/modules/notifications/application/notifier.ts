import { dueAlerts, type Alert } from "../domain/alert";

/** A delivery channel. The browser is the only one today; email will be another. */
export interface Notifier {
  send(alert: Alert): void;
}

/** Remembers what was already delivered. */
export interface DeliveryLog {
  delivered(): Set<string>;
  record(alerts: Alert[], now: number): void;
}

export function deliverDue(alerts: Alert[], now: number, log: DeliveryLog, channels: Notifier[]) {
  const due = dueAlerts(alerts, now, log.delivered());
  if (due.length === 0) return;
  log.record(due, now);
  due.forEach((alert) => channels.forEach((channel) => channel.send(alert)));
}
