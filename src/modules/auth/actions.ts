"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "@/shared/env";
import { reportError } from "@/shared/report";
import { createSupabase } from "@/shared/supabase";
import { currentUser, requireUser } from "./session";

export type AuthState = { error?: string; notice?: string };

const email = z.string().trim().pipe(z.email("Escribe un correo válido."));
const newPassword = z.string().min(8, "La contraseña necesita al menos 8 caracteres.").max(72);

const nickname = z.string().trim().max(40, "El apodo puede tener hasta 40 caracteres.");

/** Supabase checks the token; without captcha the form does not send one. */
const captchaToken = z.string().optional();

const MESSAGES: Record<string, string> = {
  invalid_credentials: "El correo o la contraseña no coinciden.",
  email_not_confirmed: "Confirma tu correo con el enlace que te enviamos.",
  user_already_exists: "Ya hay una cuenta con ese correo. Entra en ella.",
  weak_password: "Elige una contraseña más difícil de adivinar.",
  same_password: "La contraseña nueva debe ser distinta de la anterior.",
  captcha_failed: "No pudimos comprobar que eres una persona. Inténtalo de nuevo.",
  over_email_send_rate_limit: "Se enviaron demasiados correos. Espera unos minutos.",
  over_request_rate_limit: "Demasiados intentos. Espera unos minutos.",
};

function failure(error: { code?: string; message: string }): AuthState {
  const known = error.code ? MESSAGES[error.code] : undefined;
  // The message can quote the email address, so only the code is reported.
  if (!known) reportError(new Error(`auth: ${error.code ?? "unknown"}`));
  return { error: known ?? "No se pudo completar. Inténtalo de nuevo." };
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const input = z
    .object({ email, password: z.string().min(1, "Escribe tu contraseña."), captchaToken })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { captchaToken: token, ...credentials } = input.data;
  const { error } = await (await createSupabase()).auth.signInWithPassword({
    ...credentials,
    options: { captchaToken: token },
  });
  if (error) return failure(error);
  redirect("/calendar");
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const input = z.object({ email, password: newPassword, captchaToken }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { captchaToken: token, ...credentials } = input.data;
  const { data, error } = await (await createSupabase()).auth.signUp({
    ...credentials,
    options: { emailRedirectTo: `${env().siteUrl}/auth/callback`, captchaToken: token },
  });
  if (error) return failure(error);
  if (data.session) redirect("/calendar");
  return { notice: "Te enviamos un enlace. Ábrelo en este navegador para activar tu cuenta." };
}

export async function requestPasswordReset(_: AuthState, form: FormData): Promise<AuthState> {
  const input = z.object({ email, captchaToken }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { error } = await (await createSupabase()).auth.resetPasswordForEmail(input.data.email, {
    redirectTo: `${env().siteUrl}/auth/callback?next=/update-password`,
    captchaToken: input.data.captchaToken,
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

/** An empty nickname removes it. */
export async function updateNickname(_: AuthState, form: FormData): Promise<AuthState> {
  const user = await requireUser();
  const input = z.object({ nickname }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { error } = await (await createSupabase())
    .from("profiles")
    .update({ display_name: input.data.nickname })
    .eq("id", user.id);
  if (error) return failure(error);
  revalidatePath("/calendar");
  revalidatePath("/cuenta");
  return { notice: input.data.nickname ? "Apodo guardado." : "Apodo eliminado. Se mostrará tu correo." };
}

/** The user types their email to confirm. A demo has none: it is deleted by itself after a day. */
export async function deleteAccount(_: AuthState, form: FormData): Promise<AuthState> {
  const user = await requireUser();
  const typed = z.string().trim().toLowerCase().safeParse(form.get("email"));
  if (!user.email || typed.data !== user.email.toLowerCase()) {
    return { error: "Escribe el correo de tu cuenta para confirmar." };
  }
  const supabase = await createSupabase();
  const { error } = await supabase.rpc("delete_own_account");
  if (error) return failure(error);
  // Only clears the cookies: the session went with the account.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/?cuenta=eliminada");
}

export async function signInWithGoogle() {
  const { data, error } = await (await createSupabase()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${env().siteUrl}/auth/callback` },
  });
  redirect(error ? "/login?error=link" : data.url);
}

export async function signOut() {
  const user = await currentUser();
  await (await createSupabase()).auth.signOut({ scope: "local" });
  // A demo has no account to sign back in to.
  redirect(user?.isDemo ? "/" : "/login");
}
