"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "@/shared/env";
import { createSupabase } from "@/shared/supabase";
import { requireUser } from "./session";

export type AuthState = { error?: string; notice?: string };

const email = z.string().trim().pipe(z.email("Escribe un correo válido."));
const newPassword = z.string().min(8, "La contraseña necesita al menos 8 caracteres.").max(72);

const MESSAGES: Record<string, string> = {
  invalid_credentials: "El correo o la contraseña no coinciden.",
  email_not_confirmed: "Confirma tu correo con el enlace que te enviamos.",
  user_already_exists: "Ya hay una cuenta con ese correo. Entra en ella.",
  weak_password: "Elige una contraseña más difícil de adivinar.",
  same_password: "La contraseña nueva debe ser distinta de la anterior.",
  over_email_send_rate_limit: "Se enviaron demasiados correos. Espera unos minutos.",
  over_request_rate_limit: "Demasiados intentos. Espera unos minutos.",
};

function failure(error: { code?: string; message: string }): AuthState {
  const known = error.code ? MESSAGES[error.code] : undefined;
  if (!known) console.error("auth", error.code, error.message);
  return { error: known ?? "No se pudo completar. Inténtalo de nuevo." };
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const input = z
    .object({ email, password: z.string().min(1, "Escribe tu contraseña.") })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { error } = await (await createSupabase()).auth.signInWithPassword(input.data);
  if (error) return failure(error);
  redirect("/calendar");
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const input = z.object({ email, password: newPassword }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { data, error } = await (await createSupabase()).auth.signUp({
    ...input.data,
    options: { emailRedirectTo: `${env().siteUrl}/auth/callback` },
  });
  if (error) return failure(error);
  if (data.session) redirect("/calendar");
  return { notice: "Te enviamos un enlace. Ábrelo en este navegador para activar tu cuenta." };
}

export async function requestPasswordReset(_: AuthState, form: FormData): Promise<AuthState> {
  const input = z.object({ email }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { error } = await (await createSupabase()).auth.resetPasswordForEmail(input.data.email, {
    redirectTo: `${env().siteUrl}/auth/callback?next=/update-password`,
  });
  if (error) return failure(error);
  return { notice: "Si hay una cuenta con ese correo, recibirás un enlace para cambiar la contraseña." };
}

export async function updatePassword(_: AuthState, form: FormData): Promise<AuthState> {
  await requireUser();
  const input = z.object({ password: newPassword }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { error } = await (await createSupabase()).auth.updateUser(input.data);
  if (error) return failure(error);
  redirect("/calendar");
}

export async function signInWithGoogle() {
  const { data, error } = await (await createSupabase()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${env().siteUrl}/auth/callback` },
  });
  redirect(error ? "/login?error=link" : data.url);
}

export async function signOut() {
  await (await createSupabase()).auth.signOut({ scope: "local" });
  redirect("/login");
}
