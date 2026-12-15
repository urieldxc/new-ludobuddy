# Plan técnico global (React + Vite + Supabase)

Estado: aprobado. Cubre las specs 000 a 004, 006 y 007 (la 005 se eliminó). Las specs funcionales no mencionan tecnología; este documento fija el cómo.

## Decisiones

Supabase en la nube con CLI vía `npx` (sin Docker), TypeScript, CSV y PDF generados en el navegador, HeroUI + componentes propios (HeroUI requiere Tailwind CSS), solo español, zona horaria Europa/Madrid. Entorno: Node 26, npm 11; git sin inicializar (se hace en el hito 0).

## Arquitectura

- **Frontend:** React + Vite + TypeScript, móvil-first. React Router (rutas por rol), TanStack Query (datos), react-hook-form + Zod (formularios y validación del CSV), HeroUI + Tailwind. Exportar: `papaparse` (CSV, con BOM UTF-8 para acentos) y `pdfmake` (PDF con el logo de Ludosport).
- **Backend:** Supabase (Postgres, Auth, RLS). Las reglas de negocio críticas viven en **funciones SQL (RPC)**, no en el cliente, para que no se puedan saltar.
- **Reglas puras en TypeScript** (`src/domain/`): porcentaje, saldo de recuperables, plazos de aviso (2 h) y corrección, generación de sesiones, validación del CSV. Se prueban con Vitest sin red y definen el comportamiento esperado de las RPC.
- **Zona horaria:** Europa/Madrid fijada en un solo módulo y en las funciones SQL.
- **Constantes aisladas** (`src/domain/constantes.ts` y tabla `config`): plazo de aviso 2 h, mayoría de edad 18, plazo de corrección (configurable) y fechas del periodo (configurables por el Rector).

## Modelo de datos (tablas principales)

`academias`, `periodos` (fechas configurables), `perfiles` (id = `auth.users.id`, rol, academia_id, estado pendiente/activo/rechazado/desactivado, nombre, teléfono, nacimiento, motivo_rechazo), `tutores` (alumno_id, nombre, contacto, consentimiento, verificado_por), `clases` (academia, día, hora, profesor titular), `matriculas` (alumno, clase, desde, hasta), `sesiones` (clase, fecha, estado activa/cancelada, es_extra, sustituto_id), `festivos` (academia, fecha), `avisos` (alumno, sesión), `inscripciones_recuperacion` (alumno, sesión), `asistencias` (sesión, alumno, estado presente/ausente, con_aviso, tipo regular/recuperación), `invitados` y `asistencia_invitados` (nombre, correo, teléfono, sesión, consentimiento del tutor si es menor; único por correo y por teléfono), `alumno_periodo` (ludosport_plus, federado por periodo), `movimientos_saldo` (alumno, periodo, tipo generado/usado/devuelto/concedido/perdido/ajuste, cantidad, motivo, creado_por), `auditoria` (tabla, registro, antes, después, usuario, fecha), `config`.

- El **saldo de recuperables se deriva** sumando `movimientos_saldo` del periodo y nunca se edita a mano: corregir una lista es recalcular movimientos (RN34), y el cierre de periodo no necesita tarea programada (el saldo del periodo nuevo empieza en 0).
- Las **sesiones se generan por RPC** al guardar una clase y al crear un periodo (RN12, RN33); los festivos cancelan las sesiones del día (RN13).

## Seguridad (RLS) y privacidad

- Funciones auxiliares `rol_actual()` y `academia_actual()`; políticas RLS por tabla según la matriz de la spec 001. Dean limitado a su `academia_id`; Rector sin límite; alumno solo lo propio.
- **El profesor nunca lee `perfiles` ni `tutores` directamente** (RLS es por fila y no oculta columnas): ve nombres y asistencia solo mediante vistas o RPC que devuelven nombre y estado de sus sesiones (RN16, spec 001 CA6). Lo mismo para exportar.
- Escrituras sensibles (guardar lista, avisar, apuntarse, ajustar saldo, conceder recuperable, registrar invitado, cambiar de academia) solo por RPC `SECURITY DEFINER` que validan rol, ámbito y plazos en el servidor (aviso 2 h, corrección, sesión no futura) y escriben `auditoria`.
- Primer Rector: se crea por script SQL de instalación, nunca por autoregistro (spec 001, CA7). La clave `service_role` jamás va al frontend ni al repo; el frontend usa solo la `anon key` desde `.env` (ignorado por git).
- Contraseña mínima de 8 y sesión de 30 días se configuran en Supabase Auth; plantillas de correo (recuperación e invitación) en español.
- Carga CSV de alumnos: validación en el navegador (Zod) con resumen por fila, y creación de cuentas por una Edge Function con `service_role` (única pieza de servidor adicional) que envía la invitación.

## Estructura del proyecto

```
supabase/migrations/     esquema, RLS, RPC (versionado)
supabase/seed/           primer Rector y datos de prueba
src/domain/              reglas puras + tests (Vitest)
src/features/{auth,academias,clases,asistencia,seguimiento,recuperaciones,reportes}/
src/lib/{supabase,tiempo,exportar}/
src/ui/                  componentes propios sobre HeroUI
specs/                   specs, plan.md y tasks.md por funcionalidad
```

## Orden de construcción (cada hito: spec → tasks.md → TDD → DIARIO.md)

0. **Base:** git, scaffolding Vite + TS + Tailwind + HeroUI, ESLint, Vitest, proyecto Supabase de desarrollo enlazado, tipos generados, `.env`, comandos en `CLAUDE.md`.
1. **001 Autenticación y roles:** perfiles, registro con aprobación jerárquica, RLS base, primer Rector.
2. **002 Estructura académica:** academias, clases, matrículas, generación de sesiones, festivos, Ludosport+/federado, carga CSV.
3. **003 Registro de asistencia:** avisos, guardar lista, correcciones con auditoría, invitados de prueba.
4. **007 Recuperaciones y dashboard** (antes que la 004, comparte datos): movimientos de saldo, apuntarse, dashboard Dean/Rector.
5. **004 Consulta y porcentajes:** vistas del alumno, seguimiento de ausencias, periodos pasados.
6. **006 Reportes:** plantillas, CSV y PDF, comparativo del Rector, "clases de prueba sin apuntar".

## Estrategia de pruebas

- **Dominio:** Vitest sin red, con casos tomados de los criterios dado/cuando/entonces (p. ej. 3 clases, 1 aviso, 1 recuperación, saldo 0).
- **RLS y RPC:** integración con `supabase-js` contra el proyecto de desarrollo, con usuarios de prueba de cada rol (Rector, Dean A, Dean B, profesor, alumno): un Dean no ve la academia B, el profesor no ve datos personales, el aviso a menos de 2 h falla. Sin Docker no hay `supabase test db` (pgTAP); se puede añadir si luego se instala Docker.
- **Manual/e2e:** recorridos por rol en el navegador con datos de prueba antes de cada hito; Playwright, opcional más adelante.

## Riesgos

- Corregir listas con recuperables ya gastados (saldo negativo, RN34): tests de recálculo.
- Datos de menores: pruebas negativas de RLS por cada tabla.
- Los tests contra la nube comparten base de datos: datos de prueba aislados con prefijo y limpieza.
- HeroUI + Tailwind: fijar versiones compatibles al crear el proyecto.
