import { createBrowserClient } from "@supabase/ssr";
import type { ActionResult } from "@/shared/errors";
import { env } from "@/shared/env";

/**
 * Signs in as a temporary user, unless the visitor already has a session. This runs in the
 * browser because Supabase limits demos per IP: from the server, all visitors would share one.
 */
export async function startDemoSession(): Promise<ActionResult> {
  const { auth } = createBrowserClient(env().url, env().key);
  const { data } = await auth.getUser();
  if (data.user) return { ok: true };

  const { error } = await auth.signInAnonymously();
  if (!error) return { ok: true };
  if (error.status === 429) {
    return { ok: false, error: "Se abrieron muchas demos desde tu red. Inténtalo dentro de una hora." };
  }
  console.error("demo", error.code, error.message);
  return { ok: false, error: "No se pudo abrir la demo. Inténtalo de nuevo." };
}
