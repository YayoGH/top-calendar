import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/modules/auth/session";
import { DemoButton } from "@/modules/demo/ui/demo-button";
import { DayStrip, TimeLeft } from "./_components/today";

const FEATURES = [
  {
    title: "Eventos y tareas juntos",
    text: "Las tareas con fecha aparecen en su día, al lado de los eventos.",
  },
  {
    title: "Mes, semana o día",
    text: "Arrastra un evento para cambiarlo de hora o de día, también con el dedo. Con el teclado, usa Mayús y las flechas.",
  },
  {
    title: "Lo que se repite, una sola vez",
    text: "Crea el evento y elige cada cuánto vuelve. Puedes cambiar un día sin tocar los demás.",
  },
  {
    title: "Un color por calendario",
    text: "Separa trabajo, casa o estudios, y oculta lo que ahora no necesitas.",
  },
];

export default async function Home({ searchParams }: PageProps<"/">) {
  if (await currentUser()) redirect("/calendar");
  const { cuenta } = await searchParams;
  return (
    <>
      {cuenta === "eliminada" && (
        <p role="status" className="bg-ink px-5 py-3 text-white sm:px-10">Tu cuenta y todos sus datos se han eliminado.</p>
      )}
      <header className="flex items-center gap-2 px-5 py-4 sm:px-10">
        <p className="mr-auto text-3xl font-bold tracking-tight">TOP</p>
        <Link href="/login" className="btn">Entrar</Link>
        <Link href="/signup" className="btn">Crear cuenta</Link>
      </header>
      <main className="pb-20">
        <section className="grid gap-8 px-5 pt-10 pb-12 sm:px-10 lg:grid-cols-[1fr_20rem] lg:items-end lg:gap-16 lg:pt-16">
          <h1 className="max-w-[14ch] text-[clamp(2.75rem,8vw,6.5rem)] leading-[0.95] font-bold tracking-tight tabular-nums">
            <TimeLeft />
          </h1>
          <div className="grid max-w-sm gap-5">
            <p className="text-lg leading-snug">
              TOP es un calendario de eventos y tareas que deja a la vista lo que falta, no lo que ya pasó.
            </p>
            <DemoButton primary />
          </div>
        </section>
        <DayStrip />
        <section aria-label="Qué puedes hacer" className="grid gap-x-16 gap-y-10 px-5 pt-20 sm:px-10 md:grid-cols-2">
          {FEATURES.map(({ title, text }) => (
            <div key={title}>
              <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
              <p className="mt-1.5 max-w-[45ch] text-muted">{text}</p>
            </div>
          ))}
        </section>
      </main>
      <footer className="px-5 pb-10 text-sm text-muted sm:px-10">
        El código de TOP es público.{" "}
        <a href="https://github.com/YayoGH/top-calendar" className="text-accent underline">Verlo en GitHub</a>
        {" · "}
        <Link href="/privacidad" className="text-accent underline">Privacidad</Link>
      </footer>
    </>
  );
}
