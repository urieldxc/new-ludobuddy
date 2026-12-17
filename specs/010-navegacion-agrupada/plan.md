# Spec 010: Plan

Estado: aprobado (2026-12-17). Las referencias (R, CA, HU) son de `spec.md`. No hay cambios en la base de datos: todo se resuelve en el frontend con lecturas que ya permiten las políticas actuales.

## Fase 1: agrupar

### Pestañas y rutas

- Componente `ui/Pestanas.tsx` y hook `usePestana`: la pestaña activa vive en la dirección como `?pestana=…` (R3). Así no choca con `clases/:id` (sesiones de una clase) y recargar o compartir el enlace conserva la pestaña (CA5). Con una sola pestaña visible no se pinta la barra.
- En móvil la barra de pestañas se desplaza sola en horizontal y el resto de la página no (R4, CA13).
- Un contenedor por entrada, con el único `h1` y las pestañas. Las pantallas que pasan a ser pestañas bajan su `h1` a `h2`.

| Entrada (ruta) | Pestañas (valor de `pestana`) | Pantalla que contiene |
| --- | --- | --- |
| Pasar lista (`/asistencia`) | `sesiones`, `pruebas` (Dean y Rector), `reportes` (profesor) | `SesionesAsistencia`, `InvitadosSinApuntar`, `Reportes` |
| Personas (`/personas`) | `alumnos`, `cuentas`, `pendientes` | `Alumnos`, `Personas` (cuentas), solicitudes + cambios de datos + ascensos |
| Clases (`/clases`) | `clases`, `festivos` | `Clases`, `Festivos` |
| Seguimiento (`/seguimiento`) | `dashboard`, `reportes` | `Dashboard`, `Reportes` |
| Ajustes (`/ajustes`, Rector) | `academias`, `periodos` | `Academias`, `Periodos` |
| Mis alumnos (`/mis-alumnos`, profesor) | ninguna | `MisAlumnos` |

La pestaña `cuentas` es provisional: en la fase 2 se divide en Alumnos y Equipo.

### Redirecciones (R2, CA4)

`/alumnos` → `/personas?pestana=alumnos`; `/festivos` → `/clases?pestana=festivos`; `/invitados` → `/asistencia?pestana=pruebas`; `/dashboard` → `/seguimiento?pestana=dashboard`; `/reportes` → `/seguimiento?pestana=reportes` (o `/asistencia?pestana=reportes` para el profesor); `/academias` y `/periodos` → `/ajustes?pestana=…`; `/niveles` → `/personas?pestana=pendientes` (Dean y Rector) o `/mis-alumnos` (profesor).

### Menú (R1, R5)

`app/navegacion.ts` devuelve las entradas de la tabla de la spec por rol; Inicio y el menú lateral las leen de ahí, así que las tarjetas de acceso rápido se ajustan solas. Nuevo icono para Seguimiento y Ajustes si hace falta.

### Niveles se reparte

`features/niveles/Niveles.tsx` desaparece y sus piezas se reutilizan:

- `AscensosPendientes` (aprobar, rechazar y las últimas 10 resueltas) va al bloque de ascensos de la pestaña Pendientes.
- `Ajuste` (formas y rango) pasa a un botón "Ajustar nivel" en cada fila de la pestaña Alumnos. Es provisional hasta que exista la ficha (fase 2).
- `Propuesta` y la lista de mis propuestas forman `MisAlumnos`, solo para el profesor.

## Fase 2: ficha, pendientes y búsqueda

- **Ficha** (`features/alumnos/FichaAlumno.tsx`): panel que se abre al pulsar un alumno, como el detalle del dashboard. Secciones: datos personales y tutor (lectura permitida al Dean y al Rector por las políticas actuales), nivel con "Ajustar nivel" (reutiliza `Ajuste`, R7), matrículas, Ludosport+ y federado, asistencia y recuperaciones (reutiliza `DetalleAlumno`) y baja. Se retiran de la fila de la lista los controles que pasan a la ficha.
- **Lista de alumnos y Equipo:** la pestaña Alumnos pasa a listar también las cuentas no activas, con su estado y "Desactivar/Reactivar" (R12); Equipo muestra las cuentas de profesores y Deans, y sustituye a `cuentas`.
- **Búsqueda (R11):** `domain/personas.ts` con `filtrarPersonas` (texto sin distinguir mayúsculas ni tildes, estado y academia), usado por Alumnos y Equipo. En Alumnos el Rector sigue eligiendo una academia con el selector actual (la carga CSV y las matrículas necesitan una concreta); en Equipo, donde se ven cuentas de todas las academias, el filtro de academia va en la barra de filtros. Ajustado al implementar la T8.
- **Pendientes unificado y contador (R9, R10):** un contexto en el `Shell` calcula cuántas altas, cambios de datos y ascensos puede resolver el usuario, con las lecturas que ya hacen esas pantallas, y se recarga al resolver cualquiera. El menú pinta el número junto a Personas solo si es mayor que cero.

## Pruebas

- Vitest: función de menú por rol (CA1 a CA3), `Pestanas` y redirecciones (CA4, CA5), `MisAlumnos` (CA9), `filtrarPersonas` (CA12), `FichaAlumno` (CA6, CA7) y contador (CA10, CA11).
- El ámbito del Dean (CA8) ya lo cubren `seguridad_001.sql` y `seguridad_009.sql`; no se añade SQL porque no cambia la base de datos.
- Recorrido con agent-browser en móvil y escritorio, en claro y en oscuro, al cerrar cada fase.

## Riesgos

- Fase 1 mueve muchas pantallas: los tests existentes buscan por texto y rol, así que se revisan los que dependan de títulos (`h1` pasa a `h2`).
- Los enlaces antiguos guardados deben seguir funcionando: las redirecciones se prueban una a una.
- El contador hace lecturas extra al entrar y al resolver; son pocas y están acotadas por las políticas de cada rol.
