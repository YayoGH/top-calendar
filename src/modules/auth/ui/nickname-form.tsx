"use client";

import { useActionState, useState } from "react";
import { updateNickname } from "../actions";

export function NicknameForm({ nickname }: { nickname: string }) {
  // Controlled, because React empties the other fields of a form after its action.
  const [value, setValue] = useState(nickname);
  const [state, submit, pending] = useActionState(updateNickname, {});
  return (
    <form action={submit} className="grid gap-3">
      <div className="flex gap-2">
        <input name="nickname" aria-label="Apodo" maxLength={40} autoComplete="nickname" className="field" value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="btn-primary" disabled={pending}>Guardar</button>
      </div>
      {state.error && <p role="alert" className="text-sm text-now">{state.error}</p>}
      {state.notice && <p role="status" className="text-sm">{state.notice}</p>}
    </form>
  );
}
