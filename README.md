# TOP

[![CI](https://github.com/YayoGH/top-calendar/actions/workflows/ci.yml/badge.svg)](https://github.com/YayoGH/top-calendar/actions/workflows/ci.yml)

Calendario de eventos y tareas. Next.js, TypeScript y Supabase.

## Puesta en marcha

1. Copia `.env.example` a `.env.local` y rellena la URL y la clave *publishable* de Supabase.
2. Aplica `supabase/migrations` a tu proyecto.
3. En Supabase, Authentication > URL Configuration, permite `http://localhost:3000/auth/callback**`.
4. En Authentication > Sign In / Providers, activa *Anonymous sign-ins* para la demo.
   Para protegerla con Cloudflare Turnstile, activa el captcha en Attack Protection y define
   `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Van juntos: con solo uno de los dos, nadie puede entrar.
   Autoriza en Cloudflare cada dominio desde el que se entre, también el de una vista previa de Vercel.
5. `npm install` y `npm run dev`.

`npm test` no necesita Supabase: prueba las migraciones y el RLS en un Postgres embebido (PGlite).

`npm run test:e2e` recorre la app en un navegador contra un Supabase local. Necesita Docker y, la primera vez,
`npx supabase start` y `npx playwright install chromium`.

## Arquitectura

Monolito modular: `src/modules/{auth,calendar,tasks,notifications,demo}`. Cada módulo se divide en:

- `domain`: reglas puras, sin frameworks.
- `application`: casos de uso y los puertos que necesitan.
- `infrastructure`: implementaciones de esos puertos (Supabase, navegador).
- `ui` y `actions.ts`: componentes y entrada desde el cliente.

ESLint impide que las capas internas importen a las externas. `src/app` compone los módulos.

La seguridad de los datos está en el RLS de Postgres; la app nunca usa `service_role`.

## Demo

"Probar demo" crea un usuario anónimo de Supabase con datos de ejemplo. Cada visitante queda
aislado por el mismo RLS que las cuentas reales, con un máximo de 100 eventos, 100 tareas y
10 calendarios. Una tarea de `pg_cron` borra cada hora las demos de más de 24 horas.

## Avisos

Solo llegan con TOP abierto en una pestaña. Para añadir correo: otra implementación de
`Notifier`, ejecutada desde una tarea programada en el servidor, y un dominio verificado.

## Errores

Los fallos inesperados se envían a [Sentry](https://sentry.io) si existe `NEXT_PUBLIC_SENTRY_DSN`; sin
esa variable, nada sale de la app. Los informes no incluyen títulos, notas, correos ni cookies
(`src/shared/sentry-options.ts`). Para activarlo:

1. Crea una cuenta en Sentry y, en ella, un proyecto de tipo **Next.js**. Omite el asistente de
   instalación: el código ya está en el repositorio.
2. Copia el **DSN** del proyecto (Settings > Projects > tu proyecto > Client Keys).
3. Ponlo en `.env.local` como `NEXT_PUBLIC_SENTRY_DSN` y reinicia la app.
4. En Vercel, añade la misma variable en Settings > Environment Variables y vuelve a desplegar:
   se lee al compilar.

Opcional: con `SENTRY_ORG`, `SENTRY_PROJECT` y `SENTRY_AUTH_TOKEN` en Vercel, Sentry muestra el código
original en lugar del minificado. El token es secreto: no lo subas al repositorio.
