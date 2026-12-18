import "server-only";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { AppError, type ActionResult } from "./errors";

/** Runs a mutation and turns its failure into a message for the form. */
export async function runMutation(work: () => Promise<void>): Promise<ActionResult> {
  try {
    await work();
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    if (error instanceof ZodError) {
      return { ok: false, error: error.issues[0]?.message ?? "Revisa los datos." };
    }
    console.error(error);
    return { ok: false, error: "No se pudo guardar el cambio. Inténtalo de nuevo." };
  }
  revalidatePath("/calendar");
  return { ok: true };
}
