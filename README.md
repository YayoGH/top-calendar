# TOP

[![CI](https://github.com/YayoGH/top-calendar/actions/workflows/ci.yml/badge.svg)](https://github.com/YayoGH/top-calendar/actions/workflows/ci.yml)

Calendario de eventos y tareas. Next.js, TypeScript y Supabase.

## Puesta en marcha

1. Copia `.env.example` a `.env.local` y rellena la URL y la clave *publishable* de Supabase.
2. Aplica `supabase/migrations` a tu proyecto.
3. En Supabase, Authentication > URL Configuration, permite `http://localhost:3000/auth/callback**`.
4. `npm install` y `npm run dev`.

`npm test` no necesita Supabase: prueba las migraciones y el RLS en un Postgres embebido (PGlite).

## Arquitectura

Monolito modular: `src/modules/{auth,calendar,tasks,notifications}`. Cada módulo se divide en:

- `domain`: reglas puras, sin frameworks.
- `application`: casos de uso y los puertos que necesitan.
- `infrastructure`: implementaciones de esos puertos (Supabase, navegador).
- `ui` y `actions.ts`: componentes y entrada desde el cliente.

ESLint impide que las capas internas importen a las externas. `src/app` compone los módulos.

La seguridad de los datos está en el RLS de Postgres; la app nunca usa `service_role`.

## Avisos

Solo llegan con TOP abierto en una pestaña. Para añadir correo: otra implementación de
`Notifier`, ejecutada desde una tarea programada en el servidor, y un dominio verificado.
