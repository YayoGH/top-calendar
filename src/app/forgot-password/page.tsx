import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/modules/auth/actions";
import { AuthForm } from "@/modules/auth/ui/auth-form";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ForgotPasswordPage() {
  return (
    <AuthForm title="Recupera tu contraseña" submitLabel="Enviar enlace" action={requestPasswordReset} fields={["email"]}>
      <Link href="/login" className="text-sm text-accent underline">Volver</Link>
    </AuthForm>
  );
}
