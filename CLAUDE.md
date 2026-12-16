# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado del proyecto

Es una app web para las clases de Ludosport. Stack: React + Vite + TypeScript con HeroUI y Tailwind (frontend); Supabase en la nube (Postgres, Auth, RLS y funciones RPC) con la CLI vía `npx`; CSV y PDF generados en el navegador. Arquitectura, modelo de datos y orden de construcción en `specs/plan.md`; tareas por spec en `specs/*/tasks.md` (hito 0 en `specs/hito-0-base/`). Reglas de seguridad clave: el profesor nunca lee `perfiles` ni `tutores` directamente, las escrituras sensibles van por RPC con validación en servidor, y la clave `service_role` nunca va al frontend ni al repo.

## Comandos

- `npm run dev`: servidor de desarrollo de Vite.
- `npm run build`: comprueba tipos (`tsc -b`) y compila.
- `npm run typecheck`, `npm run lint` (oxlint, el linter de la plantilla de Vite), `npm run format` / `format:check` (Prettier; ignora los `.md`).
- `npm test`: todos los tests (Vitest, una pasada). `npm run test:watch`: modo vigilancia.
- Un solo archivo de tests: `npx vitest run src/lib/tiempo/tiempo.test.ts`. Un solo test por nombre: `npx vitest run -t "puede avisar justo 2 horas antes"`.
- Los tests viven junto al código (`*.test.ts(x)`); las reglas puras en `src/domain/` y los helpers de hora en `src/lib/tiempo/` (Europa/Madrid, `puedeAvisar`, `instanteMadrid`).
- Supabase: copia `.env.example` a `.env.local` con la URL y la clave publicable (nunca la `service_role`). El cliente está en `src/lib/supabase/cliente.ts` y `config.ts` rechaza claves secretas. 
- Pruebas SQL de seguridad y de RPC: `npx supabase db query --remote --yes -f supabase/tests/<archivo>.sql` (cada una termina en rollback). La función `crear-alumnos` se despliega con `npx supabase functions deploy crear-alumnos --use-api --yes`.
- Base de datos (la CLI de Supabase es una devDependency, así que no hace falta `npx`; fuera de los scripts de npm usa `npx.cmd` en PowerShell si la política de scripts lo bloquea): el proyecto `qrunykeagidnlfoopqtw` está enlazado (`supabase/`). `npm run db:nueva -- nombre` crea una migración en `supabase/migrations/`, `npm run db:push` la aplica al proyecto remoto y `npm run db:types` regenera `src/lib/supabase/tipos.ts` (no editar a mano). El proyecto está marcado como "production" en la CLI y es el único: toda migración se aplica a él directamente, así que revísala antes de `db:push`.

## Ramas

`main` (producción), `integration` (testeo) y `development`. Cada feature nueva sale de `development` en su propia rama (`feature/...`); validada, se mergea a `integration` para testeo y, si está ok, a `main`. No hagas push directo a `main`.

## Skills de frontend

Instaladas en `.claude/skills/`: `agent-browser`, `frontend-design` y `vercel-react-best-practices`. Reglas del usuario: **usa SIEMPRE la skill `frontend-design` al crear la interfaz de frontend** y **SIEMPRE `agent-browser` al crear o revisar la interfaz** (abrir la app, capturar y comprobar en móvil y escritorio). Requiere la CLI: `npm i -g agent-browser && agent-browser install`; antes de usarla ejecuta `agent-browser skills get core`.

## Flujo Spec-Driven Development

La especificación es la fuente de verdad. Vive en `specs/NNN-nombre/` con tres archivos: `spec.md`, `plan.md` y `tasks.md`.

- Orden de trabajo: spec (qué y por qué, sin tecnología) → plan (cómo) → tareas → implementación. El usuario revisa cada fase antes de pasar a la siguiente.
- Si un requisito cambia, actualiza primero la spec y después el código.
- Ante ambigüedad o contradicción en la spec, detente y pregunta; no decidas por tu cuenta. Respeta la sección "Fuera de alcance".
- Los criterios de aceptación usan formato dado/cuando/entonces, y cada tarea de `tasks.md` enlaza con los que cubre.
- Una spec por funcionalidad (por ejemplo `001-registro-asistencia`).

## Diario de cambios

[DIARIO.md](DIARIO.md) es un resumen comprimido de lo que ha cambiado, para no tener que releer specs y código completos.

- Tras implementar algo, modificar una regla o tomar una decisión relevante, añade al principio de `DIARIO.md` una entrada de una o dos líneas: `AAAA-MM-DD · tipo · qué cambió (spec/archivo)`. Hazlo en el mismo turno, sin esperar a que te lo pidan.
- Al empezar una tarea, lee solo las ~20 primeras líneas del diario (no lo importes con `@`); abre las specs completas únicamente si hace falta.
- El diario resume, no sustituye: ante conflicto manda la spec. Si crece de ~100 entradas, propón comprimir las antiguas en un resumen.

## Dominio (provisional hasta que exista `specs/001-*`)

App de registro de asistencias de alumnos de Ludosport. Estados de lista: presente y ausente (un ausente puede llevar "con aviso", que da una clase recuperable). Un alumno tiene un único registro por sesión de clase.
