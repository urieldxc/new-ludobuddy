# Spec 004: Consulta, porcentajes y seguimiento de ausencias

Estado: cerrada, pendiente de tu revisión. Deriva de `specs/000-vision` (RN2, RN11, RN13, RN16, RN21, RN26), `001`, `002` y `003`. Sin tecnología.

## Objetivo

Que cada rol consulte la asistencia que le corresponde: el alumno la suya, el profesor la de sus clases y el Dean y el Rector la de su ámbito. Incluye el porcentaje de asistencia y el seguimiento de ausencias, que se apuntan sin disparar alertas (RN11). Los recuperables y el dashboard anual se especifican en la spec 007.

## Conceptos

- **Sesión contable**: sesión de una clase en la que el alumno está matriculado, ya celebrada y no cancelada ni festiva (RN13).
- **Porcentaje de asistencia**: relación entre las sesiones contables a las que asistió y el total de sesiones contables, dentro del periodo (RN26).
- **Seguimiento de ausencias**: lista cronológica de las ausencias del alumno, indicando si llevaron aviso, si generaron recuperable y quién lo concedió (RN30).

## Reglas específicas

- R1: porcentaje de asistencia = sesiones contables a las que asistió (presente) / total de sesiones contables de sus clases matriculadas. Las ausencias, con o sin aviso, restan. Las recuperaciones no suman a este porcentaje: se muestran aparte (spec 007).
- R2: el alumno ve en su apartado: su porcentaje y el historial de sesiones del periodo con su estado; sus ausencias y su saldo de recuperables; y sus próximas sesiones, incluidas las recuperaciones a las que se apuntó.
- R3: el profesor ve únicamente la lista de cada sesión de sus clases (spec 003). No ve porcentajes ni seguimiento agregado ni el saldo de recuperables.
- R4: el Dean y el Rector ven el porcentaje y el seguimiento de ausencias de los alumnos de su ámbito (RN21), y pueden consultar periodos anteriores. El alumno y el profesor ven solo el periodo actual en la app; el profesor, además, puede exportar cualquier periodo de sus clases (spec 006, R3).

## Historias de usuario

- HU1: como alumno, quiero ver mi porcentaje de asistencia y el historial de mis sesiones del periodo.
- HU2: como alumno, quiero ver mis ausencias y cuáles me dieron recuperable.
- HU3: como alumno, quiero ver mis próximas sesiones, incluidas las recuperaciones a las que me apunté.
- HU4: como Dean, quiero ver el porcentaje y el seguimiento de ausencias de cualquier alumno de mi academia, también de periodos anteriores.
- HU5: como Rector, quiero ver lo mismo de cualquier alumno de cualquier academia y comparar academias.
- HU6: como Dean o Rector, quiero elegir el periodo y filtrar por rango de fechas.

## Criterios de aceptación (iniciales)

- CA1: dado un alumno, cuando consulta su asistencia, entonces ve solo sus propios datos.
- CA2: dado un profesor, cuando consulta una sesión de sus clases, entonces ve solo su lista y nunca fecha de nacimiento, datos del tutor, porcentajes ni recuperables (RN16, R3).
- CA3: dado un Dean, cuando consulta alumnos de otra academia, entonces el sistema se lo impide.
- CA4: dada una sesión cancelada o festiva, cuando se calcula el porcentaje, entonces no cuenta ni como asistida ni como falta (RN13).
- CA5: dado un alumno sin sesiones contables aún, cuando se muestra su porcentaje, entonces se indica "sin datos", no 0 %.
- CA6: dada una ausencia con aviso, cuando se lista en el seguimiento, entonces se marca como "con aviso" y como generadora de recuperable.
- CA7: dado un cambio de suscripción a mitad de periodo, cuando se calcula el porcentaje, entonces solo cuentan las sesiones de las clases matriculadas en cada momento (RN27).

## Fuera de alcance

Alertas automáticas (RN11), gráficos avanzados de predicción, comparativas entre alumnos visibles para otros alumnos y exportación (spec 006).

## Preguntas abiertas

Ninguna.
