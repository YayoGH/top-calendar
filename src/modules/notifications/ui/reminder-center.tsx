"use client";

import { useEffect, useState } from "react";
import { deliverDue } from "../application/notifier";
import type { Alert } from "../domain/alert";
import { browserNotifier, localDeliveryLog } from "../infrastructure/browser";

const CHECK_MS = 15_000;

/** Delivers reminders while TOP is open, as a system notification and an in-app notice. */
export function ReminderCenter({ alerts }: { alerts: Alert[] }) {
  const [notices, setNotices] = useState<Alert[]>([]);
  const [permission, setPermission] = useState(() =>
    "Notification" in window ? Notification.permission : "denied",
  );

  useEffect(() => {
    const inApp = { send: (alert: Alert) => setNotices((shown) => [...shown, alert]) };
    const check = () => deliverDue(alerts, Date.now(), localDeliveryLog, [browserNotifier, inApp]);
    const first = setTimeout(check, 0);
    const timer = setInterval(check, CHECK_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [alerts]);

  return (
    <>
      {permission === "default" && (
        <button className="btn" onClick={async () => setPermission(await Notification.requestPermission())}>
          Activar avisos
        </button>
      )}
      <div role="status" className="fixed bottom-4 right-4 z-30 grid w-72 gap-2">
        {notices.map((notice) => (
          <div key={notice.key} className="flex items-start gap-3 rounded-lg bg-ink p-3 text-sm text-white">
            <p className="min-w-0 flex-1">
              <span className="block font-semibold">{notice.title}</span>
              {notice.body}
            </p>
            <button className="underline" onClick={() => setNotices((shown) => shown.filter((n) => n.key !== notice.key))}>
              Cerrar
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
