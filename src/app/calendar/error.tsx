"use client";

export default function CalendarError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-4 p-6">
      <h1 className="text-xl font-semibold">No se pudo cargar tu calendario</h1>
      <p>Comprueba tu conexión y vuelve a intentarlo. Tus datos siguen guardados.</p>
      <button className="btn-primary" onClick={reset}>Reintentar</button>
    </main>
  );
}
