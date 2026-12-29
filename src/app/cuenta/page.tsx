import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentNickname, requireUser } from "@/modules/auth/session";
import { DeleteAccountForm } from "@/modules/auth/ui/delete-account-form";
import { NicknameForm } from "@/modules/auth/ui/nickname-form";

export const metadata: Metadata = { title: "Tu cuenta" };

export default async function AccountPage() {
  const user = await requireUser();
  // A demo has no account to manage.
  if (user.isDemo) redirect("/calendar");
  const nickname = await currentNickname();
  return (
    <main className="mx-auto grid max-w-lg gap-10 px-5 py-12">
      <div className="grid gap-3">
        <Link href="/calendar" className="text-sm text-accent underline">Volver al calendario</Link>
        <h1 className="text-3xl font-bold tracking-tight">Tu cuenta</h1>
        <p className="break-words">Entras con {user.email}.</p>
        <p className="flex gap-4 text-sm text-accent underline">
          <Link href="/update-password">Cambiar contraseña</Link>
          <Link href="/privacidad">Privacidad</Link>
        </p>
      </div>
      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Apodo</h2>
        <p>Se muestra en tu calendario en lugar del correo. Solo lo ves tú.</p>
        <NicknameForm nickname={nickname} />
      </section>
      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Eliminar la cuenta</h2>
        <p>Se borran tu cuenta, tus calendarios, tus eventos y tus tareas. No se puede deshacer.</p>
        <DeleteAccountForm />
      </section>
    </main>
  );
}
