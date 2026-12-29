import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
const sentry = process.env.NEXT_PUBLIC_SENTRY_DSN ? new URL(process.env.NEXT_PUBLIC_SENTRY_DSN).origin : "";
const TURNSTILE = "https://challenges.cloudflare.com";

const contentSecurityPolicy = Object.entries({
  "default-src": ["'self'"],
  // Next.js uses inline scripts. Avoiding 'unsafe-inline' needs nonces, which rule out static pages.
  "script-src": ["'self'", "'unsafe-inline'", TURNSTILE, isDev && "'unsafe-eval'"],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:"],
  // The demo signs in from the browser, which also reports its own errors.
  "connect-src": ["'self'", supabase, sentry],
  "frame-src": [TURNSTILE],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  // Google sign-in submits a form that redirects through Supabase.
  "form-action": ["'self'", supabase, "https://accounts.google.com"],
  "frame-ancestors": ["'none'"],
})
  .map(([directive, sources]) => [directive, ...sources.filter(Boolean)].join(" "))
  .join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Organization, project and token come from SENTRY_ORG, SENTRY_PROJECT and SENTRY_AUTH_TOKEN. Without
// a token the build skips the source maps, and Sentry shows minified stack traces.
export default withSentryConfig(nextConfig, {
  silent: true,
  telemetry: false,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
});
