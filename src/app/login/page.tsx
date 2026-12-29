import type { Metadata } from "next";
import Link from "next/link";
import { signIn, signInWithGoogle } from "@/modules/auth/actions";
import { AuthForm } from "@/modules/auth/ui/auth-form";
import { DemoButton } from "@/modules/demo/ui/demo-button";
import { env } from "@/shared/env";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <AuthForm
      title="Entra en tu calendario"
      submitLabel="Entrar"
      action={signIn}
      fields={["email", "password"]}
      initialError={error ? "El enlace no es válido o ya caducó. Entra o pide otro." : undefined}
    >
      {env().googleAuth && (
        <form action={signInWithGoogle}>
          <button className="btn w-full">Entrar con Google</button>
        </form>
      )}
      <p className="flex justify-between text-sm text-accent underline">
        <Link href="/signup">Crear cuenta</Link>
        <Link href="/forgot-password">Olvidé mi contraseña</Link>
      </p>
      <div className="border-t border-line pt-5">
        <DemoButton />
      </div>
    </AuthForm>
  );
}
