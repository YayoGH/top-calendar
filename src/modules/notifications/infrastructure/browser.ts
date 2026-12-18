import { z } from "zod";
import type { DeliveryLog, Notifier } from "../application/notifier";
import { GRACE_MS } from "../domain/alert";

export const browserNotifier: Notifier = {
  send(alert) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      // The tag collapses duplicates when TOP is open in several tabs.
      new Notification(alert.title, { body: alert.body, tag: alert.key });
    } catch {
      // Chrome on Android only allows this from a service worker; the in-app notice remains.
    }
  },
};

const STORAGE_KEY = "top:delivered-alerts";
const logSchema = z.record(z.string(), z.number());

function read(): Record<string, number> {
  try {
    return logSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"));
  } catch {
    return {};
  }
}

export const localDeliveryLog: DeliveryLog = {
  delivered: () => new Set(Object.keys(read())),
  record(alerts, now) {
    const recent = Object.entries(read()).filter(([, at]) => now - at < 2 * GRACE_MS);
    const added = alerts.map((a) => [a.key, now] as const);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries([...recent, ...added])));
  },
};
