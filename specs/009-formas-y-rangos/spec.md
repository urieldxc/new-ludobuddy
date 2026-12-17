# Spec 009: Formas, armas y rangos

Estado: aprobada (2026-12-17), con las tres propuestas de "Preguntas abiertas" aceptadas. Amplía `specs/002-estructura-academica` (clases), `specs/004-consulta-porcentajes` (porcentajes) y `specs/007-recuperaciones-dashboard` (dashboard). Sin tecnología.

## Objetivo

Que cada alumno tenga una forma que está cursando y un rango, que cada clase sea de una forma concreta y que el dashboard muestre la asistencia de cada forma. Los ascensos los propone el instructor y los aprueba el Dean o el Rector.

## Conceptos

- **Forma**: nivel que cursa un alumno. Se muestra como insignia de color.
- **Formas básicas** (sable largo): F1, F2 e Ypsilon. Se cursan en orden y de una en una.
- **Formas avanzadas**: F3, F4 y F5, cada una en tres armas: sable largo (L), bastón (S, de "staff") y dagas (D). Son 9: F3L, F4L, F5L, F3S, F4S, F5S, F3D, F4D, F5D. Se pueden cursar varias a la vez.
- **Rango**: Novizzio, Iniziato, Academico, Cavaliere (en ese orden). Es independiente de la forma.
- **Examen**: el instructor marca que un alumno lo ha aprobado; el ascenso no cuenta hasta que lo aprueba el Dean o el Rector.

## Historias de usuario

- HU1: como alumno, quiero ver mis insignias de forma y mi rango en mi perfil.
- HU2: como profesor, quiero marcar que un alumno de mis clases ha aprobado un examen (de forma, de arma o de rango) para que se apruebe.
- HU3: como Dean, quiero aprobar o rechazar los ascensos de los alumnos de mi academia.
- HU4: como Rector, quiero aprobar o rechazar los ascensos de cualquier academia.
- HU5: como Dean, quiero que cada clase tenga una forma, para saber qué se cursa en ella.
- HU6: como Dean o Rector, quiero ver en el dashboard el porcentaje de asistencia de cada forma respecto a los alumnos apuntados.

## Reglas

- R1: todo alumno tiene una forma básica o, si ha terminado Ypsilon, ninguna básica y sus formas avanzadas. Un alumno nuevo empieza en F1 y en Novizzio.
- R2: la forma básica avanza solo al siguiente paso: F1 → F2 → Ypsilon. No se salta ni se retrocede.
- R3: las formas avanzadas de sable largo (F3L, F4L, F5L) se abren al terminar Ypsilon. El alumno las cursa por defecto desde F3L.
- R4: terminado Ypsilon, el alumno puede añadir las armas que quiera (bastón y dagas), cada una con sus formas F3, F4 y F5. Dentro de cada arma se avanza en orden (F3 → F4 → F5).
- R5: un alumno puede cursar varias formas avanzadas a la vez (por ejemplo F4L y F3D).
- R6: los rangos avanzan de uno en uno en el orden indicado. El rango no se deduce de la forma: se concede aparte.
- R7: el profesor solo puede proponer ascensos de alumnos matriculados en sus clases. La propuesta indica el alumno y qué se aprueba: una forma, un arma nueva o un rango.
- R8: solo el Dean (de su academia) y el Rector aprueban o rechazan.
- R9: hasta que se aprueba, el alumno sigue como estaba. Al rechazar se puede indicar un motivo, que ve el profesor.
- R10: un alumno no puede tener a la vez dos propuestas pendientes de lo mismo (misma forma o mismo rango).
- R11: queda registrado quién propuso, quién resolvió, cuándo, y el estado de antes y después.
- R12: cada clase tiene exactamente una forma, elegida al crearla (por ejemplo, los lunes F4L). El Dean puede cambiarla.
- R13: porcentaje de asistencia de una forma = presentes / (alumnos apuntados a las clases de esa forma) en las sesiones contables del periodo. Faltan tanto quienes avisaron como quienes no dijeron nada; las dos cuentan como no asistencia (coherente con spec 004, R1). Ejemplo: 10 apuntados y 6 que van, 60 %.
- R14: las sesiones canceladas o festivas no cuentan, y una forma sin sesiones contables muestra "sin datos", no 0 % (spec 004, CA4 y CA5).
- R15: el profesor no ve el rango ni el historial de ascensos de otras academias y sigue sin ver fecha de nacimiento, tutor ni porcentajes (spec 001 y 004).

## Criterios de aceptación

- CA1 (insignias): dado un alumno con F4L y F3D aprobadas, cuando abre su perfil, entonces ve las insignias F4L y F3D y su rango.
- CA2 (proponer): dado un profesor, cuando marca que un alumno de su clase aprobó el examen de F2, entonces queda una propuesta pendiente y el alumno sigue en F1.
- CA3 (aprobar): dado un Dean con una propuesta de su academia, cuando la aprueba, entonces el alumno pasa a F2 y queda registrado.
- CA4 (rechazar): dada una propuesta pendiente, cuando se rechaza con motivo, entonces el alumno no cambia y el profesor ve el motivo.
- CA5 (ámbito): dado un Dean, cuando intenta aprobar una propuesta de otra academia, entonces el sistema se lo impide.
- CA6 (sin atajos): dado un profesor o un alumno, cuando intenta cambiar una forma o un rango directamente, entonces el sistema se lo impide.
- CA7 (orden): dado un alumno en F1, cuando se propone Ypsilon, o cuando se propone un rango saltándose uno, entonces el sistema lo impide.
- CA8 (avanzadas): dado un alumno que terminó Ypsilon, cuando se aprueba F3D, entonces cursa F3L y F3D a la vez. Un alumno que no ha terminado Ypsilon no puede recibir F3L ni ninguna arma.
- CA9 (arma): dado un alumno que terminó Ypsilon, cuando se aprueba el arma bastón, entonces empieza en F3S.
- CA10 (clase): dado un Dean, cuando crea una clase, entonces debe elegir su forma, y no puede dejarla sin ella.
- CA11 (dashboard): dada la forma F4L con 10 alumnos apuntados y 6 presentes en una sesión, cuando se muestra el dashboard, entonces su asistencia es 60 %.
- CA12 (sin datos): dada una forma sin sesiones contables, cuando se muestra en el dashboard, entonces dice "sin datos".

## Fuera de alcance

Que el alumno pida él mismo un ascenso, exámenes con nota o fecha, diplomas o certificados, que el dashboard muestre el rango o los ascensos, cambios de forma con efecto retroactivo en el porcentaje de periodos pasados, y avisos por correo.

## Decisiones

Aprobadas el 2026-12-17:

1. Las clases existentes quedan "sin forma" hasta que el Dean las edite; no salen en el dashboard por forma. Los alumnos actuales empiezan en F1 y Novizzio.
2. Un alumno puede estar matriculado en una clase de una forma que aún no cursa; no cuenta en el dashboard de esa forma hasta que la tenga.
3. El Dean (su academia) y el Rector pueden ajustar directamente la forma y el rango de un alumno, sin examen. Queda registrado.
