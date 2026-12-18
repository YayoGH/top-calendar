/** An expected failure whose message is safe and useful to show to the user. */
export class AppError extends Error {}

export type ActionResult = { ok: true } | { ok: false; error: string };
