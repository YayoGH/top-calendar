"use client";

import { useActionState } from "react";
import { deleteAccount } from "../actions";

export function DeleteAccountForm() {
  const [state, submit, pending] = useActionState(deleteAccount, {});
  return (
    <form action={submit} className="grid gap-3">
      <label className="grid gap-1 text-sm">
        Escribe tu correo para confirmar
        <input name="email" type="email" required autoComplete="off" className="field" />
      </label>
      {state.error && <p role="alert" className="text-sm text-now">{state.error}</p>}
      <button className="btn justify-self-start text-now" disabled={pending}>Eliminar mi cuenta</button>
    </form>
  );
}
