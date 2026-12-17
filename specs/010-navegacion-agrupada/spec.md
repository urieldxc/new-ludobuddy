# Spec 010: Navegación agrupada y ficha única del alumno

Estado: aprobada (2026-12-17), con las tres propuestas de "Preguntas abiertas" aceptadas. Reorganiza pantallas de las specs 001, 002, 003, 004, 006, 007, 008 y 009 sin cambiar sus reglas. Sin tecnología.

## Objetivo

Que el menú tenga pocas entradas con sentido y que cada cosa se haga en un solo sitio. Hoy un Dean ve 11 entradas y un Rector 13, y la lista de alumnos aparece en tres pantallas (Personas, Alumnos y Niveles) con acciones distintas.

## Historias de usuario

- HU1: como Dean o Rector, quiero un menú corto con las tareas agrupadas, para encontrar cada cosa sin recorrer muchas entradas.
- HU2: como Dean o Rector, quiero ver y gestionar a un alumno desde una sola ficha (datos, nivel, matrículas, asistencia y recuperaciones), en lugar de saltar entre pantallas.
- HU3: como Dean o Rector, quiero ver juntas todas las cosas pendientes de aprobar y un aviso en el menú cuando haya alguna.
- HU4: como Dean o Rector, quiero buscar y filtrar personas, porque la lista crece.
- HU5: como profesor, quiero proponer el ascenso de mis alumnos desde una pantalla suya, sin ver nada que no me corresponda.

## Menú por rol

| Rol | Entradas |
| --- | --- |
| Rector y Dean | Inicio, Pasar lista, Personas, Clases, Seguimiento y, solo el Rector, Ajustes |
| Profesor | Inicio, Pasar lista, Mis alumnos |
| Alumno | Inicio, Mis clases, Mi asistencia, Recuperar (sin cambios) |

Pestañas dentro de cada entrada:

| Entrada | Pestañas |
| --- | --- |
| Pasar lista | Sesiones; Pruebas (invitados sin apuntar, Dean y Rector); Reportes (solo el profesor) |
| Personas | Alumnos; Equipo (profesores y Deans); Pendientes |
| Clases | Clases; Festivos |
| Seguimiento | Dashboard; Reportes |
| Ajustes (Rector) | Academias; Periodos |

"Niveles" desaparece como entrada: el nivel de un alumno se cambia desde su ficha.

## Reglas

### Fase 1: agrupar

- R1: las entradas del menú son las de la tabla anterior. Cada pantalla que existe hoy sigue existiendo, ahora como pestaña de su entrada, con las mismas reglas y permisos.
- R2: cada rol solo ve las entradas y pestañas que le corresponden. Las rutas antiguas (por ejemplo `/alumnos` o `/niveles`) siguen funcionando y llevan a la pestaña nueva.
- R3: la pestaña seleccionada se refleja en la dirección, para poder recargar o compartir el enlace.
- R4: en móvil, las pestañas caben sin cortar contenido y se puede llegar a todas.
- R5: las tarjetas de acceso rápido de Inicio se ajustan a las entradas nuevas.

### Fase 2: ficha única, pendientes y búsqueda

- R6: en la pestaña Alumnos, cada alumno se abre en una ficha con: datos personales, nivel (rango y formas), clases en las que está matriculado, Ludosport+ y federado, asistencia y recuperaciones del periodo, y la baja.
- R7: promocionar a un alumno se hace en su ficha. El Dean (su academia) y el Rector fijan directamente la forma y el rango, sin examen, con las validaciones de la spec 009 (decisión 3). Queda registrado.
- R8: el profesor no tiene ficha. "Mis alumnos" le muestra solo el nombre y el nivel de los alumnos de sus clases, y le deja proponer un ascenso (spec 009, R7). No ve datos personales, tutor ni porcentajes (spec 001 y 004).
- R9: la pestaña Pendientes reúne, en tres bloques, las altas por aprobar, los cambios de datos y los ascensos propuestos por profesores, con las mismas acciones y permisos de hoy (specs 001, 008 y 009).
- R10: junto a "Personas" el menú muestra el número total de cosas pendientes que ese usuario puede resolver. Si no hay ninguna, no muestra nada.
- R11: en Alumnos y Equipo hay un buscador por nombre y un filtro por estado (activa, desactivada) y, para el Rector, por academia. Se puede combinar.
- R12: la lista de Alumnos muestra el nivel de cada uno (insignias) y las cuentas desactivadas se distinguen de las activas.

## Criterios de aceptación

- CA1 (menú): dado un Dean, cuando abre la app, entonces ve Inicio, Pasar lista, Personas, Clases y Seguimiento, y no ve Ajustes, Alumnos, Niveles, Festivos, Pruebas, Dashboard ni Reportes como entradas sueltas.
- CA2 (rector): dado el Rector, cuando abre Ajustes, entonces ve las pestañas Academias y Periodos.
- CA3 (profesor): dado un profesor, cuando abre la app, entonces ve Inicio, Pasar lista y Mis alumnos, y nada de Personas.
- CA4 (rutas antiguas): dado un enlace guardado a `/festivos`, cuando se abre, entonces se muestra la pestaña Festivos de Clases.
- CA5 (pestaña en la dirección): dada la pestaña Pendientes abierta, cuando se recarga la página, entonces sigue en Pendientes.
- CA6 (ficha): dado un Dean en la pestaña Alumnos, cuando pulsa un alumno, entonces ve su ficha con datos, nivel, matrículas, asistencia y recuperaciones.
- CA7 (promocionar): dado un Dean en la ficha de un alumno de su academia, cuando fija una forma y un rango válidos y guarda, entonces el alumno cambia y queda registrado; con una combinación no válida no puede guardar.
- CA8 (ámbito): dado un Dean, cuando intenta abrir la ficha de un alumno de otra academia, entonces el sistema se lo impide.
- CA9 (profesor): dado un profesor en Mis alumnos, cuando propone el examen de un alumno de su clase, entonces queda pendiente de aprobación y no ve ningún dato personal.
- CA10 (pendientes): dado un Dean con una alta, un cambio de datos y un ascenso por resolver, cuando abre Personas, entonces el menú muestra 3 y la pestaña Pendientes los lista en tres bloques.
- CA11 (aviso a cero): dado un Dean sin nada pendiente, cuando mira el menú, entonces Personas aparece sin número.
- CA12 (búsqueda): dado un Dean con 40 alumnos, cuando escribe "gil" y filtra por activas, entonces solo ve las activas cuyo nombre lo contiene.
- CA13 (móvil): dado un móvil, cuando abre una entrada con pestañas, entonces puede cambiar de pestaña sin desplazar horizontalmente toda la página.

## Fuera de alcance

Cambiar reglas de negocio o permisos, rediseñar el aspecto de las pantallas, buscador global de toda la app, notificaciones por correo, y cualquier cambio en la base de datos que no sea necesario para el contador de pendientes.

## Ajuste posterior

2026-12-17, al implementar la T3: el profesor exporta hoy la asistencia de sus clases desde Reportes (spec 006, HU1 y HU2) y el menú nuevo no le daba sitio. Se le añade la pestaña Reportes dentro de Pasar lista, sin entrada nueva en el menú. El Dean y el Rector siguen con Reportes en Seguimiento.

## Fases

- **Fase 1** (R1 a R5, CA1 a CA5, CA13): reorganizar menú, rutas y pestañas con las pantallas actuales. No toca la base de datos.
- **Fase 2** (R6 a R12, CA6 a CA12): ficha única, "Mis alumnos", Pendientes unificado, contador y búsqueda. Cada fase se revisa y se puede fusionar por separado.

## Decisiones

Aprobadas el 2026-12-17:

1. El profesor tiene la entrada "Mis alumnos" (el antiguo Niveles recortado a nombre, nivel y proponer ascenso).
2. Al final de Pendientes se ven las últimas 10 propuestas de ascenso ya resueltas.
3. El contador del menú cuenta cada solicitud como 1, sin distinguir tipos.
