import "server-only";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { AppError, type ActionResult } from "./errors";
import { reportError } from "./report";

/** Raised by limit_demo_rows() in the database. */
const DEMO_LIMIT = "TP001";

/** Runs a mutation and turns its failure into a message for the form. */
export async function runMutation(work: () => Promise<void>): Promise<ActionResult> {
  try {
    await work();
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    if (error instanceof ZodError) {
      return { ok: false, error: error.issues[0]?.message ?? "Revisa los datos." };
    }
    if (error instanceof Error && "code" in error && error.code === DEMO_LIMIT) {
      return { ok: false, error: "La demo llegó a su límite. Elimina algo o crea una cuenta." };
    }
    reportError(error);
    return { ok: false, error: "No se pudo guardar el cambio. Inténtalo de nuevo." };
  }
  revalidatePath("/calendar");
  return { ok: true };
}
