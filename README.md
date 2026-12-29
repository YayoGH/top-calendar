# TOP

[![CI](https://github.com/YayoGH/top-calendar/actions/workflows/ci.yml/badge.svg)](https://github.com/YayoGH/top-calendar/actions/workflows/ci.yml)

Calendario de eventos y tareas que deja a la vista lo que falta del día, no lo que ya pasó.

**[Probar la demo](https://top-calendar-iota.vercel.app)**: sin registro, con datos de ejemplo.

![Vista de semana: lo que ya pasó aparece rayado y una línea marca la hora actual](docs/semana.png)

<img src="docs/movil.png" width="280" alt="La misma semana en un teléfono">

- Eventos y tareas en la misma vista, por mes, semana o día.
- Los eventos se mueven con el ratón, con el dedo (mantén pulsado) o con el teclado (Mayús y flechas).
- Series que se repiten, con cambios en un solo día o en toda la serie.
- Varios calendarios por color y avisos en el navegador.

Hecho con Next.js 16, React 19, TypeScript, Supabase (Postgres) y Tailwind 4.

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

Monolito modular: `src/modules/{auth,calendar,tasks,notifications,demo}`, compuestos por `src/app`. El
diagrama muestra las dependencias principales; ESLint impide que una capa interna importe a una externa.

```mermaid
flowchart LR
  ui["ui<br>componentes"] --> actions["actions.ts<br>entrada del servidor"]
  actions --> application["application<br>casos de uso y puertos"]
  application --> domain["domain<br>reglas puras"]
  actions --> infrastructure["infrastructure<br>Supabase, navegador"]
  infrastructure -. implementa los puertos .-> application
  infrastructure --> db[("Postgres<br>con RLS")]
```

## Decisiones técnicas

- **La seguridad está en la base de datos.** Cada fila tiene dueño y el RLS de Postgres decide quién la ve.
  La app actúa siempre como el usuario y nunca usa `service_role`, así que un fallo en una consulta no
  expone datos de otra persona. Una clave compuesta impide además guardar un evento en un calendario ajeno.
- **Las series se guardan una sola vez.** Un evento semanal es una fila con su regla, que se expande al
  mostrarla. Cambiar un solo día lo excluye de la serie y crea un evento suelto, en una única transacción.
- **Las horas sobreviven al cambio de horario.** La regla se calcula sobre fechas, no sobre instantes: una
  reunión de las 9:00 sigue siendo a las 9:00 cuando cambia la hora. Las tareas usan hora local sin zona,
  porque "el viernes a las 9" no debe moverse al viajar.
- **La demo es una cuenta de verdad.** Usa un usuario anónimo de Supabase con las mismas tablas y el
  mismo RLS, no una versión simulada. Un disparador limita su tamaño y se borra a las 24 horas.

## Pruebas

- **Reglas y casos de uso** con Vitest, sin base de datos.
- **Migraciones y RLS** en un Postgres embebido (PGlite): se comprueba que un usuario no puede leer ni
  tocar los datos de otro.
- **De extremo a extremo** con Playwright contra un Supabase real en Docker: cuentas, demo, arrastre con
  ratón y dedo, teclado y reglas de accesibilidad WCAG AA.

Todo se ejecuta en cada pull request.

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

## Licencia

[MIT](LICENSE).
