"use client";

import { useEffect } from "react";
import { captureException } from "@sentry/nextjs";

export default function CalendarError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    // Errors with a digest come from the server, which already reported them.
    if (!error.digest) captureException(error);
  }, [error]);
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-4 p-6">
      <h1 className="text-xl font-semibold">No se pudo cargar tu calendario</h1>
      <p>Comprueba tu conexión y vuelve a intentarlo. Tus datos siguen guardados.</p>
      <button className="btn-primary" onClick={retry}>Reintentar</button>
    </main>
  );
}
