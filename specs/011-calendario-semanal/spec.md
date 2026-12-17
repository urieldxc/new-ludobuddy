# Spec 011: Calendario semanal y pasar lista de hoy

Estado: aprobada (2026-12-17), con las tres propuestas de "Preguntas abiertas" aceptadas. Cambia la presentación de las pantallas de las specs 002, 003 y 010 sin cambiar sus reglas. Sin tecnología.

## Objetivo

Ver los horarios de un vistazo en un calendario y que pasar lista sea directo: lo primero que aparece son las clases de hoy.

## Historias de usuario

- HU1: como Dean, Rector o profesor, quiero ver en Clases un calendario semanal con los horarios marcados, para entender la semana de la academia de un vistazo.
- HU2: como Dean o Rector, quiero abrir una clase desde el calendario para editarla o ver sus sesiones.
- HU3: como Dean, Rector o profesor, quiero que Pasar lista me ofrezca las sesiones de hoy, para empezar a pasar lista sin buscarla.
- HU4: como Dean, Rector o profesor, quiero ver el calendario de la semana en Pasar lista, para abrir también sesiones de otros días.
- HU5: como Dean, Rector o profesor, quiero que la tabla de sesiones solo salga si pulso "Ver como lista", para no tener una pantalla recargada.

## Reglas

### Calendario semanal (Clases y Pasar lista)

- R1: es una rejilla de lunes a domingo; cada clase es un bloque en su día y hora, con su nombre y su forma si la tiene. Las clases inactivas no aparecen.
- R2: se puede avanzar y retroceder de semana y volver a la actual con un botón "Hoy". El día de hoy aparece destacado.
- R3: en móvil la semana se muestra día a día (un día visible, con navegación entre días) en lugar de siete columnas.
- R4: si dos clases coinciden a la misma hora el mismo día, se muestran las dos sin taparse.
- R5: los festivos y las sesiones canceladas de la semana se marcan de forma distinta a una sesión normal.
- R6: cada rol ve las clases que ya ve hoy: el profesor las suyas, el Dean las de su academia, el Rector las de la academia elegida.

### Clases

- R7: el calendario es lo primero que se ve en la pestaña Clases; la tabla de gestión actual sigue disponible debajo o tras un botón "Ver como lista" (se decide en el plan).
- R8: al pulsar un bloque, el Dean y el Rector abren esa clase para editarla o ver sus sesiones. El profesor solo ve el detalle, sin editar.

### Pasar lista

- R9: lo principal de la pestaña Sesiones son las sesiones de hoy. Si hay una sola, se ofrece abrirla directamente; si hay varias, se elige cuál con su hora y nombre.
- R10: si hoy no hay sesiones, se dice y se sigue ofreciendo el calendario.
- R11: debajo de las de hoy está el calendario semanal; pulsar una sesión de otro día la abre.
- R12: un botón "Ver como lista" muestra la tabla actual de sesiones (últimos 7 días y próximos 7). Mientras no se pulse, la tabla no aparece; el botón pasa a "Ver calendario" para volver.
- R13: pasar lista sigue las mismas reglas de la spec 003 (plazos, estados, permisos); aquí solo cambia cómo se llega a la sesión.

## Criterios de aceptación

- CA1: dado un Dean con clases el lunes y el miércoles, cuando abre Clases, entonces ve la semana con un bloque en lunes y otro en miércoles a su hora.
- CA2: dado un calendario, cuando pulsa "Semana siguiente" y luego "Hoy", entonces vuelve a la semana actual con hoy destacado.
- CA3: dado un Dean, cuando pulsa un bloque de clase, entonces abre su edición; dado un profesor, entonces solo ve el detalle.
- CA4: dado que hoy hay tres sesiones, cuando abre Pasar lista, entonces ve las tres para elegir y la tabla de sesiones no se ve.
- CA5: dado que hoy hay una sola sesión, cuando abre Pasar lista, entonces puede abrirla con un solo gesto.
- CA6: dado que hoy no hay sesiones, cuando abre Pasar lista, entonces ve el aviso y el calendario.
- CA7: dado Pasar lista, cuando pulsa "Ver como lista", entonces aparece la tabla de sesiones; al pulsar "Ver calendario" desaparece.
- CA8: dado un móvil, cuando abre el calendario, entonces ve un día a la vez y puede cambiar de día.
- CA9: dado un profesor, entonces solo ve sus clases en ambos calendarios.

## Fuera de alcance

- Crear o mover clases arrastrando bloques en el calendario.
- Vista mensual.
- Calendario para el alumno (Mis clases no cambia).
- Duración de las clases: hoy una clase solo tiene día y hora de inicio; el bloque tiene una altura fija.

## Preguntas abiertas (propuestas)

1. Como las clases no tienen duración, propongo bloques de altura fija (una hora) y no añadir el dato.
2. En Clases propongo que "Ver como lista" muestre la tabla de gestión actual (con crear/editar) y el calendario sea la vista por defecto, igual que en Pasar lista.
3. Las sesiones de hoy ya pasadas o canceladas se muestran, marcadas, para poder revisar una lista.
