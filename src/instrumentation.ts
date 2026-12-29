import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/shared/sentry-options";

export function register() {
  if (sentryOptions.dsn) Sentry.init(sentryOptions);
}

export const onRequestError = Sentry.captureRequestError;
