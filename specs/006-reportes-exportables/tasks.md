# Spec 006: Tareas

Estado: borrador para tu revisión. Se ejecutan tras la spec 004 (ya hecha). Cada tarea sigue TDD (rojo, verde, refactor) y termina con una entrada en `DIARIO.md`. Las referencias (R, CA, HU) son de `spec.md`.

## Alcance frente a lo ya construido

- Ya existe: la lista de una sesión (`obtener_lista`), el seguimiento de un alumno (`seguimiento_alumno`), los datos del dashboard, la comparativa entre academias y "Clases de prueba sin apuntar". Los reportes los reutilizan: no se recalcula nada en el informe.
- Los archivos se generan en el navegador al descargar (R7) y no se guardan. El CSV usa `papaparse`, ya instalado.
- Nuevo en servidor: solo lo que el profesor necesita sin ver datos personales (asistencia de una clase por rango) y los datos de alumnos para Dean y Rector (listados y fichas).
- Fuera de alcance: envío por correo, Excel (.xlsx) e historial de reportes.

## Datos y reglas (sin interfaz)

- [ ] T1: dominio, plantillas de columnas por tipo de reporte y rol: qué columnas existen, cuáles van por defecto y cuáles puede añadir o quitar cada rol (el profesor no elige y nunca recibe correo, teléfono, nacimiento, tutor, Ludosport+ ni federación). Cubre R1, R8, CA3, CA8. Hecho si un test comprueba que el profesor no puede pedir una columna personal aunque la fuerce.
- [ ] T2: dominio, CSV: `generarCsv(columnas, filas)` con encabezados claros en español, BOM UTF-8 y separador `;` para que Excel en español lo abra bien, escapado de comillas y saltos de línea, y protección contra fórmulas (valores que empiezan por `=`, `+`, `-` o `@`). Cubre CA4, R4. Hecho si los tests pasan con acentos, ñ, comas y comillas.
- [ ] T3: dominio, cabecera y nombre del archivo: academia, ámbito, periodo, rango de fechas y fecha y hora de generación (Europa/Madrid), y nombre automático del archivo. Cubre R4, R7, CA5. Hecho si los tests pasan con un rango dentro y fuera del periodo.
- [ ] T4: dominio, filas de cada reporte: lista de sesión (alumnos con presente o ausente con o sin aviso, recuperación y invitados marcados como "invitado", R2), asistencia de una clase por rango, ficha de alumno, dashboard de academia, comparativa entre academias (R9) y listado de alumnos con Ludosport+ y federado por periodo. Cubre CA1, CA7, R2, R9. Hecho si cada tipo tiene su test con datos de ejemplo.
- [ ] T5: migración y RPC `reporte_clase(clase, desde, hasta)` para el titular, el sustituto, el Dean y el Rector: devuelve solo nombre, fecha, estado y aviso (más el tipo de recuperación e invitado). Cubre HU2, CA2, CA3. Hecho si un profesor ajeno recibe error y la respuesta no trae ningún dato personal.
- [ ] T6: RPC `listado_alumnos(academia, periodo)` para Dean y Rector con los datos del alumno (correo, teléfono, nacimiento, tutor, Ludosport+ y federado del periodo), limitado a su ámbito. Cubre R1, CA7, CA8. Hecho si el Dean de otra academia y el profesor reciben error.
- [ ] T7: pruebas SQL de seguridad de la 006 (profesor titular, sustituto, profesor ajeno, Dean A y B, Rector, alumno): CA2, CA3, CA6, CA7, CA8. Hecho si pasan junto a las suites anteriores.

## PDF y descargas

- [ ] T8: generador de PDF en el navegador con cabecera (academia, ámbito, rango, fecha de generación, logo) y tabla legible en español; carga diferida para no engordar la aplicación. Cubre R6, CA5. Hecho si el PDF de prueba se abre bien en móvil y escritorio.
- [ ] T9: descarga: botones "CSV" y "PDF" reutilizables que generan el archivo al pulsar, con el nombre automático y sin guardar nada. Cubre R7. Hecho si ambos formatos descargan desde la misma pantalla.

## Pantallas

- [ ] T10: profesor: exportar la lista de una sesión (en la pantalla de la lista) y la asistencia de una de sus clases por rango de fechas y periodo, solo nombre y asistencia. Cubre HU1, HU2, CA1, CA2, CA3. Hecho si un profesor no ve ninguna opción de columnas.
- [ ] T11: Dean y Rector: pantalla "Reportes" con el tipo (lista de sesión, asistencia de clase, ficha de alumno, dashboard de academia, listado de alumnos, pruebas sin apuntar), el ámbito, el periodo o rango y la selección de columnas dentro de su rol. Cubre HU3, HU4, R5, R8, R10, CA6, CA7, CA8. Hecho si el Dean solo puede elegir su academia.
- [ ] T12: Rector: comparativo entre academias con alumnos activos, asistencia media, ausencias con y sin aviso y recuperables pendientes. Cubre HU4, R9. Hecho si la academia sin datos sale como "sin datos".
- [ ] T13: recorrido manual con agent-browser (profesor, Dean y Rector) en móvil y escritorio, abriendo el CSV y el PDF descargados. Hecho si todos los CA tienen prueba o recorrido.

## Decisiones que necesito de ti antes de empezar

1. **Separador del CSV:** propongo `;` con BOM UTF-8, porque Excel en español abre así las columnas bien. ¿Te vale o prefieres `,`?
2. **Librería PDF:** propongo `pdfmake` (la del plan) cargada solo al pulsar "PDF". ¿De acuerdo?
3. **Logo de Ludosport:** necesito el archivo del logo para la cabecera del PDF (R6). Mientras no lo tenga, uso solo el nombre "Ludosport" en texto. ¿Me lo pasas más adelante?
4. **Protección contra fórmulas en el CSV:** propongo prefijar con una comilla los valores que empiezan por `=`, `+`, `-` o `@` (un nombre malicioso podría ejecutar una fórmula al abrirlo en Excel). ¿De acuerdo?
5. **Comparativa (R9):** la 004 ya tiene la tabla del Rector; propongo reutilizarla y añadir solo las ausencias con aviso y los recuperables pendientes a su exportación. ¿Te parece bien?
