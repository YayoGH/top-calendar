import "server-only";
import { redirect } from "next/navigation";
import { createSupabase } from "@/shared/supabase";

/** Verifies the session's signature; null when there is none. */
export async function currentUser() {
  const { data } = await (await createSupabase()).auth.getClaims();
  if (!data) return null;
  return {
    id: data.claims.sub,
    email: data.claims.email ?? "",
    isDemo: data.claims.is_anonymous === true,
  };
}

/** Like currentUser(), but redirects to the login page when there is no session. */
export async function requireUser() {
  return (await currentUser()) ?? redirect("/login");
}
