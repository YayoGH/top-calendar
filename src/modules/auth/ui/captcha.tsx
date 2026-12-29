"use client";

import { useEffect, useRef, useState } from "react";
import { env } from "@/shared/env";
import { loadTurnstile, UNKNOWN_DOMAIN } from "../infrastructure/turnstile";

export const captchaRequired = () => env().turnstileSiteKey !== undefined;

const BLOCKED = "No se pudo cargar la verificación de seguridad. Desactiva el bloqueador de anuncios y recarga la página.";
const WRONG_ADDRESS = "La verificación de seguridad no está autorizada en esta dirección. Entra desde la dirección principal de TOP.";

type Props = {
  /** Receives null whenever the previous token can no longer be used. */
  onToken: (token: string | null) => void;
  /** Tokens work once, so a new value here requests a new one. */
  attempt: unknown;
};

/** Stays invisible unless Cloudflare needs the visitor to do something. */
export function Captcha({ onToken, attempt }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string>();
  const siteKey = env().turnstileSiteKey;

  useEffect(() => {
    if (!siteKey) return;
    let remove: (() => void) | undefined;
    let active = true;
    loadTurnstile()
      .then((turnstile) => {
        if (!active || !container.current) return;
        const id = turnstile.render(container.current, {
          sitekey: siteKey,
          appearance: "interaction-only",
          "response-field": false,
          callback: (token) => {
            setError(undefined);
            onToken(token);
          },
          "expired-callback": () => onToken(null),
          "error-callback": (code) => {
            setError(code === UNKNOWN_DOMAIN ? WRONG_ADDRESS : BLOCKED);
            onToken(null);
          },
        });
        if (id) remove = () => turnstile.remove(id);
      })
      .catch(() => active && setError(BLOCKED));
    return () => {
      active = false;
      remove?.();
      onToken(null);
    };
  }, [siteKey, attempt, onToken]);

  return (
    <>
      <div ref={container} />
      {error && <p role="alert" className="text-sm text-now">{error}</p>}
    </>
  );
}
