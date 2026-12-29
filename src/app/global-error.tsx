"use client";

import { useEffect } from "react";
import { captureException } from "@sentry/nextjs";
import "./globals.css";

/** Replaces the whole page, so it brings its own document and styles. */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    // Errors with a digest come from the server, which already reported them.
    if (!error.digest) captureException(error);
  }, [error]);
  return (
    <html lang="es">
      <body>
        <title>TOP</title>
        <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-4 p-6">
          <h1 className="text-xl font-semibold">Algo falló</h1>
          <p>No pudimos mostrar esta página. Tus datos siguen guardados.</p>
          <button className="btn-primary" onClick={retry}>Reintentar</button>
        </main>
      </body>
    </html>
  );
}
