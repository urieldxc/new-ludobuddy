# Spec 011: Plan

Solo frontend: no hay migraciones ni RPC nuevas. Las lecturas usan las políticas RLS actuales (el profesor ya lee sus sesiones y clases; el Dean, las de su academia; el Rector, todas).

## Piezas

- `src/domain/calendario.ts` (+test, TDD): funciones puras de fechas. `lunesDe(fecha)`, `diasDeSemana(lunes)` (7 fechas), `sumarDias`, `bloquesPorDia(eventos)` y `solapes(eventos)` (agrupa bloques que coinciden a la misma hora para que no se tapen, R4). Cubre R1, R2, R4.
- `src/ui/CalendarioSemanal.tsx` (+test): componente genérico. Recibe `eventos: {id, fecha, hora, titulo, forma?, estado: 'normal' | 'cancelada' | 'festivo', onElegir | href}` y `lunes`. Pinta cabecera con día y número, rejilla por horas (altura fija de una hora, propuesta 1), bloque por evento, hoy destacado, botones "Semana anterior", "Hoy", "Semana siguiente". En móvil muestra un solo día con flechas (R3). Los festivos son una franja del día, las canceladas un bloque tachado (R5). Cubre R1–R5.
- `src/features/clases/CalendarioClases.tsx` (+test): construye los eventos desde `clases` (activas, sin tabla de sesiones: sirve para semanas sin sesiones generadas) y `festivos` de la academia; usa `useAcademia`. Al pulsar un bloque aparece un panel con "Editar" y "Sesiones". Cubre R6, R7, R8, HU1, HU2.
- `Clases.tsx`: pasa a tener un conmutador "Ver como lista" / "Ver calendario". Por defecto calendario; "Editar" del panel abre la vista de lista con el formulario cargado (la tabla de gestión actual no cambia, propuesta 2). El estado del conmutador es local.
- `src/features/asistencia/Sesiones.tsx` se divide en:
  - `SesionesHoy` (+test): sesiones de hoy (incluidas pasadas y canceladas, marcadas, propuesta 3). Una sola → botón "Pasar lista" directo; varias → tarjetas con hora y nombre para elegir; ninguna → aviso (R9, R10).
  - `CalendarioSesiones`: lee `sesiones` de la semana visible (lunes a domingo) con el nombre de la clase y sus festivos; pulsar un bloque navega a `/asistencia/:id` (R11).
  - `TablaSesiones`: la tabla actual (±7 días), sin cambios.
  - `SesionesAsistencia`: compone `SesionesHoy` + `CalendarioSesiones` por defecto y `TablaSesiones` bajo el botón "Ver como lista" / "Ver calendario" (R12). Cubre CA4–CA7.
- El profesor no tiene entrada Clases en el menú; su calendario es el de Pasar lista, ya filtrado por RLS (R6, CA9).

## Decisiones

- Calendario de Clases desde `clases` + `festivos`; el de Pasar lista desde `sesiones`, porque ahí cuenta lo que se puede abrir (canceladas, extras, sustitutos).
- Fechas en Europa/Madrid con `hoyMadrid()`; la semana empieza en lunes.
- Sin librería de calendario: una rejilla CSS basta y evita dependencias.
- Altura de bloque fija; el rango de horas se ajusta a la primera y última clase de la semana (con margen) para no pintar toda la noche.

## Riesgos

- Dos clases a la misma hora: se reparten el ancho de la celda (R4); con muchas, el nombre se trunca y el título completo va en `title`.
- Cambio de hora (octubre/marzo): las fechas son `YYYY-MM-DD` y las horas locales, así que no dependen del desfase.
