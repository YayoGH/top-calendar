import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/modules/auth/actions";
import { AuthForm } from "@/modules/auth/ui/auth-form";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignUpPage() {
  return (
    <AuthForm title="Crea tu cuenta" submitLabel="Crear cuenta" action={signUp} fields={["email", "new-password"]}>
      <p className="flex justify-between text-sm text-accent underline">
        <Link href="/login">Ya tengo cuenta</Link>
        <Link href="/privacidad">Privacidad</Link>
      </p>
    </AuthForm>
  );
}
