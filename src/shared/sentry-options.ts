import type { init } from "@sentry/nextjs";

type Options = NonNullable<Parameters<typeof init>[0]>;

/**
 * Shared by the browser and the server. Reports carry the error and where it happened, never
 * titles, notes, emails or anything else the user wrote.
 */
export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    stackFrameVariables: false,
  },
  // Clicks record the label of the element, which can be the title of a task.
  beforeBreadcrumb: (breadcrumb) => (breadcrumb.category === "navigation" ? breadcrumb : null),
} satisfies Options;
