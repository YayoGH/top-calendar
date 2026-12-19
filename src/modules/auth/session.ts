import "server-only";
import { redirect } from "next/navigation";
import { createSupabase } from "@/shared/supabase";

/** Verifies the session's signature; redirects to the login page when there is none. */
export async function requireUser() {
  const { data } = await (await createSupabase()).auth.getClaims();
  if (!data) redirect("/login");
  return {
    id: data.claims.sub,
    email: data.claims.email ?? "",
    isDemo: data.claims.is_anonymous === true,
  };
}
