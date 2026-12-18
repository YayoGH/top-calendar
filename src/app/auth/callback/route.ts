import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/shared/env";
import { createSupabase } from "@/shared/supabase";

const DESTINATIONS = ["/calendar", "/update-password"];

/** Finishes sign-up confirmation, password recovery and Google sign-in. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next") ?? "/calendar";
  if (code) {
    const { error } = await (await createSupabase()).auth.exchangeCodeForSession(code);
    if (!error) {
      // A fixed list, so the link cannot send anyone to another site.
      const path = DESTINATIONS.includes(next) ? next : "/calendar";
      return NextResponse.redirect(new URL(path, env().siteUrl));
    }
  }
  return NextResponse.redirect(new URL("/login?error=link", env().siteUrl));
}
