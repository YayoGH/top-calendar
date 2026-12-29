import { execSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;
const baseURL = `http://localhost:${PORT}`;

/** Read from the local stack, so the tests can never write to the project in .env.local. */
function localSupabase() {
  const status = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8" }));
  return { url: status.API_URL as string, key: (status.PUBLISHABLE_KEY ?? status.ANON_KEY) as string };
}
const supabase = localSupabase();

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    locale: "es-ES",
    timezoneId: "Europe/Madrid",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } }],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: baseURL,
    timeout: 180_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: supabase.url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: supabase.key,
      SITE_URL: baseURL,
      GOOGLE_AUTH_ENABLED: "false",
      // Empty rather than absent, so .env.local cannot turn on the captcha or the error reports.
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
      NEXT_PUBLIC_SENTRY_DSN: "",
    },
  },
});
