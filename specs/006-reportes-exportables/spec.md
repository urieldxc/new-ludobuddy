# Spec 006: Reportes exportables (CSV y PDF)

Estado: cerrada, pendiente de tu revisión. Deriva de `specs/000-vision` (RN16, RN21, RN22, RN31), `003`, `004` y `007`. Sin tecnología.

## Objetivo

Que el profesor exporte las asistencias de sus sesiones y que Dean y Rector exporten el seguimiento de sus alumnos, en CSV (datos para hojas de cálculo) y en PDF (documento para imprimir o compartir).

## Conceptos

- **Reporte**: conjunto de datos de asistencia para un ámbito (sesión, clase, alumno, academia) y un rango de fechas.
- **Formato CSV**: tabla en texto plano, una fila por registro, pensada para abrir en una hoja de cálculo.
- **Formato PDF**: documento maquetado con cabecera (academia, ámbito, rango de fechas y fecha de generación).

## Reglas específicas

- R1: los reportes no son solo de asistencia: se pueden exportar listas de alumnos, asistencias y otros datos del alumno (correo, teléfono, Ludosport+ pagado o no por periodo, federado o no por periodo, y datos personales). El Dean y el Rector pueden exportar todos los datos de los alumnos de su ámbito, incluida la fecha de nacimiento y los datos del tutor. El profesor solo exporta nombre y asistencia (RN16 revisada).
- R8: cada tipo de reporte tiene una plantilla de columnas predefinida; el Dean y el Rector pueden añadir o quitar columnas dentro de lo que su rol permite. El profesor no elige columnas.
- R5: los exportables son configurables según el tipo: el usuario elige el ámbito (una clase, un alumno, toda la academia) y el rango de fechas (un periodo, un año completo, el periodo anterior, etc.) y exporta lo que necesite dentro de lo que su rol permite.
- R6: el alumno no exporta su asistencia; solo la ve (spec 004). El PDF lleva cabecera con el logo de Ludosport (que aportará el usuario) y una tabla legible en español.
- R7: los archivos exportados se generan al descargar, con nombre automático; no se guardan en la app.
- R2: los invitados a clase de prueba aparecen como "invitado" en los reportes de su sesión y no entran en porcentajes (RN31, spec 003, R10).
- R3: cada usuario exporta solo lo que su rol le permite (spec 001, matriz de permisos). El profesor puede exportar cualquier periodo de sus clases (solo nombre y asistencia); Dean y Rector, cualquier periodo de su ámbito.
- R9: el comparativo entre academias del Rector tiene una fila por academia con: alumnos activos, asistencia media, ausencias con y sin aviso, y recuperables pendientes.
- R10: el apartado "Clases de prueba sin apuntar" (spec 003, R12) se puede exportar por Dean (su academia) y Rector (todas).
- R4: todo reporte indica el periodo y el rango de fechas, y la fecha y hora de generación.

## Historias de usuario

- HU1: como profesor, quiero exportar la lista de una sesión a CSV o PDF.
- HU2: como profesor, quiero exportar la asistencia de una de mis clases en un rango de fechas.
- HU3: como Dean, quiero exportar el dashboard de mi academia y el seguimiento de un alumno concreto.
- HU4: como Rector, quiero exportar lo mismo de cualquier academia y un resumen comparativo entre academias.

## Criterios de aceptación (iniciales)

- CA1: dado un profesor, cuando exporta la lista de una sesión suya, entonces obtiene los alumnos con su estado (presente o ausente, con o sin aviso) y los invitados marcados como tales.
- CA2: dado un profesor, cuando intenta exportar una sesión que no es suya, entonces el sistema se lo impide.
- CA3: dado un reporte exportado por un profesor, cuando se genera, entonces contiene solo nombre y asistencia: sin correo, teléfono, fecha de nacimiento, tutor, Ludosport+ ni federación (R1).
- CA7: dado el Dean, cuando exporta un listado de alumnos con Ludosport+ y federado, entonces cada fila muestra su valor en el periodo elegido y solo incluye alumnos de su academia.
- CA8: dado el Dean o el Rector, cuando añade o quita columnas de la plantilla, entonces el archivo solo incluye las elegidas y nunca datos fuera de su ámbito.
- CA4: dado un reporte en CSV, cuando se abre en una hoja de cálculo, entonces los acentos y la ñ se ven bien y cada columna tiene un encabezado claro.
- CA5: dado un reporte en PDF, cuando se abre, entonces muestra la academia, el ámbito, el rango de fechas y la fecha de generación (R4).
- CA6: dado el Dean, cuando exporta el dashboard, entonces solo incluye alumnos de su academia.

## Fuera de alcance

Programación de envíos automáticos por correo, exportación a Excel (.xlsx) y guardar historial de reportes generados.

## Reportes disponibles (iniciales)

Lista de sesión (profesor, Dean, Rector); asistencia de una clase por rango (profesor, Dean, Rector); ficha de un alumno (Dean, Rector); dashboard de academia (Dean, Rector; el Rector, además, comparativo entre academias); y listados de alumnos con datos adicionales como Ludosport+ y federación (Dean, Rector).

## Preguntas abiertas

Ninguna.
