"use client";

import { useActionState, useState, type ReactNode } from "react";
import type { AuthState } from "../actions";
import { Captcha, captchaRequired } from "./captcha";

type Props = {
  title: string;
  submitLabel: string;
  action: (state: AuthState, form: FormData) => Promise<AuthState>;
  fields: ("email" | "password" | "new-password")[];
  initialError?: string;
  /** Off for forms used with an open session, which Supabase does not challenge. */
  captcha?: boolean;
  children?: ReactNode;
};

const FIELDS = {
  email: { name: "email", type: "email", label: "Correo", autoComplete: "email" },
  password: { name: "password", type: "password", label: "Contraseña", autoComplete: "current-password" },
  "new-password": {
    name: "password",
    type: "password",
    label: "Contraseña (mínimo 8 caracteres)",
    autoComplete: "new-password",
  },
};

export function AuthForm({ title, submitLabel, action, fields, initialError, captcha = true, children }: Props) {
  const [state, submit, pending] = useActionState(action, { error: initialError });
  const [token, setToken] = useState<string | null>(null);
  const challenged = captcha && captchaRequired();
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <p className="text-5xl font-bold tracking-tight">TOP</p>
      <h1 className="text-xl font-semibold">{title}</h1>
      <form action={submit} className="grid gap-4">
        {fields.map((key) => {
          const { label, ...input } = FIELDS[key];
          return (
            <label key={key} className="grid gap-1 text-sm">
              {label}
              <input {...input} required className="field" />
            </label>
          );
        })}
        {challenged && (
          <>
            <input type="hidden" name="captchaToken" value={token ?? ""} />
            <Captcha onToken={setToken} attempt={state} />
          </>
        )}
        {state.error && <p role="alert" className="text-sm text-now">{state.error}</p>}
        {state.notice && <p role="status" className="text-sm">{state.notice}</p>}
        <button className="btn-primary" disabled={pending || (challenged && !token)}>
          {submitLabel}
        </button>
      </form>
      {children}
    </main>
  );
}
