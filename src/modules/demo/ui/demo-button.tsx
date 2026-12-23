"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { startDemoSession } from "@/modules/auth/infrastructure/demo-session";
import { Captcha, captchaRequired } from "@/modules/auth/ui/captcha";
import { seedDemoAction } from "../actions";

/** `primary` is for pages where the demo is the main action. */
export function DemoButton({ primary = false }: { primary?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  function open() {
    startTransition(async () => {
      const session = await startDemoSession(token);
      if (!session.ok) {
        setAttempt((n) => n + 1);
        return setError(session.error);
      }
      const seeded = await seedDemoAction(Intl.DateTimeFormat().resolvedOptions().timeZone);
      if (!seeded.ok) return setError(seeded.error);
      router.push("/calendar");
    });
  }

  return (
    <div className="grid gap-1.5">
      <button className={`${primary ? "btn-primary py-2.5" : "btn"} w-full`} onClick={open} disabled={pending || (captchaRequired() && !token)}>
        {pending ? "Preparando la demo…" : "Probar demo"}
      </button>
      <p className="text-sm text-muted">Sin registro. Tendrás un calendario propio con ejemplos durante 24 horas.</p>
      <Captcha onToken={setToken} attempt={attempt} />
      {error && <p role="alert" className="text-sm text-now">{error}</p>}
    </div>
  );
}
