"use client";

import { useActionState, type ReactNode } from "react";
import type { AuthState } from "../actions";

type Props = {
  title: string;
  submitLabel: string;
  action: (state: AuthState, form: FormData) => Promise<AuthState>;
  fields: ("email" | "password" | "new-password")[];
  initialError?: string;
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

export function AuthForm({ title, submitLabel, action, fields, initialError, children }: Props) {
  const [state, submit, pending] = useActionState(action, { error: initialError });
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
        {state.error && <p role="alert" className="text-sm text-now">{state.error}</p>}
        {state.notice && <p role="status" className="text-sm">{state.notice}</p>}
        <button className="btn-primary" disabled={pending}>
          {submitLabel}
        </button>
      </form>
      {children}
    </main>
  );
}
