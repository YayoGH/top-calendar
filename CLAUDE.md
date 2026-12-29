# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

TOP is a calendar of events and tasks: Next.js 16.5 (App Router, React 19), TypeScript, Supabase, Tailwind 4, Zod 4. User-facing text, error messages and lint messages are in Spanish; keep new ones in Spanish.

## Commands

```bash
npm run dev          # dev server (needs .env.local, see .env.example)
npm run lint         # ESLint, including the layer-boundary rules below
npm run typecheck    # next typegen && tsc --noEmit
npm test             # vitest run, all of tests/**/*.test.ts
npx vitest run tests/rls.test.ts          # one file
npx vitest run -t "name of the test"      # one test by name
npm run test:e2e     # Playwright; needs Docker and `npx supabase start` first
npm run build
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck, test and build in that order. A parallel `e2e` job runs Playwright (`e2e/*.spec.ts`) on a production build against a local Supabase, configured in `supabase/config.jsonc`; it never uses the project in `.env.local`. The build needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set but never contacts Supabase, so placeholders work.

Tests need no Supabase. `tests/demo.test.ts` tests `seedDemo` with mock repositories. `tests/rls.test.ts` applies every file in `supabase/migrations` (sorted) to an embedded Postgres (PGlite), including the demo limits (`TP001`), after stubbing the parts of Supabase they rely on (`anon`/`authenticated` roles, `auth.uid()`, `auth.jwt()`, `auth.users`, and `cron.schedule`, since PGlite has no pg_cron). If a new migration uses another Supabase feature, add a stub there. The `as(user, sql)` helper runs SQL as a given user to check RLS.

## Pull requests

- Merging to `main` deploys to production. Merge a PR only when the user asks for that PR to be merged; opening one is not a request to merge it.
- Before merging, every check must have passed and the `claude-review` comments must be read: a green `claude-review` only means that it finished. If a check fails or a comment reports a real problem, do not merge; tell the user.
- Merge with `gh pr merge --squash`. The PR title and description become the commit on `main`, so write them to explain what changes and why, and keep them current.

## Architecture

Modular monolith: `src/modules/{auth,calendar,tasks,notifications,demo}`, composed by the routes in `src/app`. Each module has layers, and `eslint.config.mjs` enforces the dependency direction:

- `domain/`: pure rules and Zod schemas. Must not import frameworks (next, react, @supabase, server-only, `@/shared/supabase`, `@/shared/action`) or any other layer.
- `application/`: use cases plus the ports (interfaces) they need, e.g. `calendar/application/ports.ts`. May import domain only (and framework-free shared code).
- `infrastructure/`: port implementations (Supabase repositories, browser APIs).
- `ui/`: client components. Must not touch Supabase or `supabase-*` files; they go through `actions.ts`.
- `actions.ts`: `"use server"` entry points. The pattern is: `requireUser()` → build the repository with `createSupabase()` → `runMutation(() => useCase(repo, input))`.

Shared pieces in `src/shared`:

- `supabase.ts`: `createSupabase()` builds a server client that acts as the signed-in user. Security lives entirely in Postgres RLS; the app never uses `service_role`.
- `action.ts`: `runMutation()` returns an `ActionResult` (`{ ok } | { ok: false, error }`) and revalidates `/calendar`. Only `AppError` messages, the first `ZodError` issue and the demo-limit Postgres error (`TP001`) reach the user; anything else goes through `reportError()` (`report.ts`: log plus Sentry) and is replaced by a generic message. Throw `AppError` for expected failures the user should read.
- `time.ts`: dates are `DateKey` strings (`YYYY-MM-DD`, compare as strings); weeks start on Monday; timezone conversion through `@date-fns/tz` (`toLocal`, `fromLocal`).
- `env.ts`: environment variables validated with Zod.
- `sentry-options.ts`: Sentry is off without `NEXT_PUBLIC_SENTRY_DSN`. Reports must never carry user content: do not put titles, notes or emails in the message of an error you report.

Users delete their own account through the `delete_own_account` Postgres function (`security definer`, no arguments, acts on `auth.uid()`). New tables with user data must reference `auth.users` with `on delete cascade`, and `/privacidad` must keep describing what is stored and who processes it.

`src/proxy.ts` (Next 16's replacement for middleware) only refreshes the Supabase session cookie; access is enforced by `requireUser()` (`modules/auth/session.ts`, redirects to `/login`) and RLS.

### Events and recurrence

An event's `when` is either `timed` (UTC instants plus an IANA timezone) or `allDay` (inclusive `startDate`/`endDate`). Recurring events are stored once with an RRULE and expanded client-side over a range (`calendar/domain/recurrence.ts`, using `rrule`); the repository returns them unexpanded. Editing or deleting a single occurrence uses excluded dates, and replacing one is atomic through the `exclude_event_occurrence` / `replace_event_occurrence` Postgres functions.

### Demo mode

"Probar demo" signs in an anonymous Supabase user and seeds sample data (`modules/demo`). Demo users are isolated by the same RLS as real accounts. A trigger (`limit_demo_rows`) caps them at 100 events, 100 tasks and 10 calendars and raises `TP001`; a `pg_cron` job deletes demos older than 24 hours. If anonymous sign-in is protected with Cloudflare Turnstile, the Supabase captcha setting and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` must be on together: with only one, nobody can sign in.

### Notifications

Reminders only fire while TOP is open in a browser tab (`notifications/infrastructure/browser.ts`). Other channels (such as email) would be another implementation of the `Notifier` port, run from a scheduled server job.

## Setup

Copy `.env.example` to `.env.local`, apply `supabase/migrations` to the Supabase project, allow `http://localhost:3000/auth/callback**` as a redirect URL (the code builds it as `${SITE_URL}/auth/callback`; `SITE_URL` defaults to `http://localhost:3000`, so set it and allow that URL in deployments), and enable anonymous sign-ins for the demo.
