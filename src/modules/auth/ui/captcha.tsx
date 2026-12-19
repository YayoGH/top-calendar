"use client";

import { useEffect, useRef, useState } from "react";
import { env } from "@/shared/env";
import { loadTurnstile } from "../infrastructure/turnstile";

export const captchaRequired = () => env().turnstileSiteKey !== undefined;

type Props = {
  /** Receives null whenever the previous token can no longer be used. */
  onToken: (token: string | null) => void;
  /** Tokens work once, so a new value here requests a new one. */
  attempt: unknown;
};

/** Stays invisible unless Cloudflare needs the visitor to do something. */
export function Captcha({ onToken, attempt }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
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
            setFailed(false);
            onToken(token);
          },
          "expired-callback": () => onToken(null),
          "error-callback": () => {
            setFailed(true);
            onToken(null);
          },
        });
        if (id) remove = () => turnstile.remove(id);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      remove?.();
      onToken(null);
    };
  }, [siteKey, attempt, onToken]);

  return (
    <>
      <div ref={container} />
      {failed && (
        <p role="alert" className="text-sm text-now">
          No se pudo cargar la verificación de seguridad. Desactiva el bloqueador de anuncios y recarga la página.
        </p>
      )}
    </>
  );
}
