import type { Metadata } from "next";
import { updatePassword } from "@/modules/auth/actions";
import { requireUser } from "@/modules/auth/session";
import { AuthForm } from "@/modules/auth/ui/auth-form";

export const metadata: Metadata = { title: "Contraseña nueva" };

export default async function UpdatePasswordPage() {
  await requireUser();
  return (
    <AuthForm title="Elige una contraseña nueva" submitLabel="Guardar contraseña" action={updatePassword} fields={["new-password"]} captcha={false} />
  );
}
