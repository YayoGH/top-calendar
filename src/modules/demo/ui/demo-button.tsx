"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { startDemoSession } from "@/modules/auth/infrastructure/demo-session";
import { seedDemoAction } from "../actions";

export function DemoButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function open() {
    startTransition(async () => {
      const session = await startDemoSession();
      if (!session.ok) return setError(session.error);
      const seeded = await seedDemoAction(Intl.DateTimeFormat().resolvedOptions().timeZone);
      if (!seeded.ok) return setError(seeded.error);
      router.push("/calendar");
    });
  }

  return (
    <div className="grid gap-1.5 border-t border-line pt-5">
      <button className="btn w-full" onClick={open} disabled={pending}>
        {pending ? "Preparando la demo…" : "Probar demo"}
      </button>
      <p className="text-sm text-muted">Sin registro. Tendrás un calendario propio con ejemplos durante 24 horas.</p>
      {error && <p role="alert" className="text-sm text-now">{error}</p>}
    </div>
  );
}
