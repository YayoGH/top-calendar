import { z } from "zod";

const schema = z.object({
  url: z.url("Falta NEXT_PUBLIC_SUPABASE_URL en .env.local"),
  key: z.string("Falta NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local").min(1),
  siteUrl: z.url(),
  turnstileSiteKey: z.string().optional(),
  googleAuth: z.boolean(),
});

export const env = () =>
  schema.parse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    siteUrl: process.env.SITE_URL ?? "http://localhost:3000",
    // Must match the captcha setting in Supabase Auth: on with a key, off without one.
    turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined,
    googleAuth: process.env.GOOGLE_AUTH_ENABLED === "true",
  });
