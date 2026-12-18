import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "./env";

/** Acts as the signed-in user, so RLS applies to every query. */
export async function createSupabase() {
  const store = await cookies();
  return createServerClient(env().url, env().key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(items) {
        try {
          items.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes the session.
        }
      },
    },
  });
}

export type Supabase = Awaited<ReturnType<typeof createSupabase>>;
