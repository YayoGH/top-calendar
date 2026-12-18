import { expect, it, vi } from "vitest";
import { deliverDue, type DeliveryLog } from "@/modules/notifications/application/notifier";
import { GRACE_MS } from "@/modules/notifications/domain/alert";

it("delivers each due alert once and ignores future and stale ones", () => {
  const now = 1_000_000_000;
  const alert = (key: string, fireAt: number) => ({ key, title: key, body: "", fireAt });
  const alerts = [alert("due", now - 1000), alert("future", now + 1000), alert("stale", now - GRACE_MS - 1)];
  const sent = new Set<string>();
  const log: DeliveryLog = {
    delivered: () => new Set(sent),
    record: (items) => items.forEach((a) => sent.add(a.key)),
  };
  const send = vi.fn();
  deliverDue(alerts, now, log, [{ send }]);
  deliverDue(alerts, now, log, [{ send }]);
  expect(send.mock.calls.map(([a]) => a.key)).toEqual(["due"]);
});
