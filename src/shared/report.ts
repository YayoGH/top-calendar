import "server-only";
import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";

/** Logs an unexpected failure that the user only sees as a generic message, and sends it to Sentry. */
export function reportError(error: unknown) {
  console.error(error);
  Sentry.captureException(error);
  // Without this, the server could stop before the report leaves.
  after(() => Sentry.flush(2000));
}
