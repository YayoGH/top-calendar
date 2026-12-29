import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacidad" };

const SECTIONS = [
  {
    title: "Qué guarda TOP",
    text: "Tu correo, tu contraseña cifrada, tu apodo (si creas la cuenta con Google, al principio es tu nombre) y lo que tú escribes: calendarios, eventos y tareas. En la app solo lo ves tú, aunque quien administra el proyecto tiene acceso técnico a la base de datos. No se vende ni se usa para publicidad.",
  },
  {
    title: "Quién lo procesa",
    text: "Supabase guarda la cuenta y los datos. Vercel aloja la web. Cloudflare comprueba que quien entra es una persona. Sentry recibe los errores técnicos, sin tus títulos, notas ni correo.",
  },
  {
    title: "Cookies",
    text: "Solo las necesarias para mantener tu sesión. El navegador recuerda además qué avisos ya te mostró. No hay analítica ni seguimiento.",
  },
  {
    title: "La demo",
    text: "No pide ningún dato tuyo. Se borra entera, con lo que hayas escrito, pasadas unas 24 horas.",
  },
  {
    title: "Cómo borrar tus datos",
    text: "En el calendario, abre «Tu cuenta» y elige «Eliminar mi cuenta». Se borra todo al momento. Si el proveedor conserva copias de seguridad, desaparecen cuando estas caducan.",
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto grid max-w-2xl gap-8 px-5 py-12">
      <div className="grid gap-3">
        <Link href="/" className="text-sm text-accent underline">Volver a TOP</Link>
        <h1 className="text-3xl font-bold tracking-tight">Privacidad</h1>
        <p>TOP es un proyecto personal. Esto es lo que ocurre con tus datos.</p>
      </div>
      {SECTIONS.map(({ title, text }) => (
        <section key={title} className="grid gap-1.5">
          <h2 className="text-xl font-semibold">{title}</h2>
          <p>{text}</p>
        </section>
      ))}
      <p className="text-sm text-muted">
        ¿Tienes dudas?{" "}
        <a href="https://github.com/YayoGH/top-calendar/issues" className="text-accent underline">Pregunta en GitHub</a>, sin incluir datos personales: es público.
      </p>
    </main>
  );
}
