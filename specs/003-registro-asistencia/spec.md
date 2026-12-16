# Spec 003: Registro de asistencia

Estado: cerrada, pendiente de tu revisión. Deriva de `specs/000-vision` (RN1 a RN6, RN19 a RN25, RN28, RN29), `001` y `002`. Sin tecnología.

## Objetivo

Que el alumno avise fácilmente de que no irá a una sesión, que el profesor pase lista de forma rápida y que toda corrección quede auditada. La lista real del profesor es la que cuenta (RN22).

## Conceptos

- **Sesión**: ocurrencia concreta de una clase (spec 002).
- **Aviso**: declaración del alumno, hasta 2 horas antes del inicio, de que no irá (RN25).
- **Lista**: registro de asistencia de una sesión, con un estado por alumno.
- **Recuperación**: asistencia de un alumno a una sesión que no es una de sus clases matriculadas, consumiendo un recuperable (RN20).
- **Plazo de corrección**: tiempo que tiene el profesor para editar la lista (24 h por defecto, configurable; RN5).

## Reglas específicas

- R1: la lista tiene solo dos estados: **presente** y **ausente**. No hay "tarde" ni "justificado" como estados.
- R2: un ausente puede llevar la marca **con aviso**, si el alumno avisó hasta 2 horas antes (RN25). Solo un ausente con aviso genera un recuperable (RN23).
- R3: al abrir la lista, todos los matriculados vienen como presentes y los que avisaron vienen como ausentes con aviso; el profesor solo cambia las excepciones y guarda.
- R4: el alumno se apunta él mismo desde la app a una sesión de recuperación de su academia o de otra mientras tenga saldo; puede cancelar hasta 2 horas antes (RN25, RN28). El profesor lo ve en su lista como recuperación.
- R5: pueden pasar lista el profesor titular, el sustituto asignado a esa sesión y el Dean de la academia. El Dean puede hacerlo en cualquier momento; el titular y el sustituto, dentro del plazo de corrección (RN5).

- R6: el Dean puede conceder un recuperable a una falta sin aviso de forma excepcional; queda auditado (RN6, RN30).
- R7: los invitados a clase de prueba gratuita los registra antes el Dean (o el Rector) con nombre, correo, teléfono y el día de su clase de prueba (RN31). Aparecen en la lista de esa sesión como extras y el profesor marca si asistieron. Cada invitado solo dispone de una clase de prueba: la app impide registrar otra con el mismo correo o teléfono. No es un alumno: no tiene suscripción ni recuperables.
- R9: si el invitado es menor de edad, el profesor marca en la lista que su tutor dio el consentimiento y anota el contacto del tutor; no hay cuenta de tutor.
- R10: los invitados aparecen en los reportes de la sesión como "invitado" y no entran en porcentajes ni en el dashboard de alumnos.
- R8: las ausencias (con y sin aviso) no disparan alertas; se acumulan y se ven en el apartado de seguimiento del alumno, del Dean y del Rector (RN11).

- R11: la lista real manda (RN22): si un alumno avisó pero el profesor lo marca presente, es presente y no genera recuperable. Si una corrección cambia estados ya guardados, los movimientos del saldo se recalculan y puede quedar saldo negativo (RN34, spec 007, R8).

- R12: los invitados que no llegan a apuntarse se conservan en un apartado "Clases de prueba sin apuntar", visible para el Dean y el Rector (RN37).

## Historias de usuario

- HU1: como alumno, quiero avisar desde el móvil, en pocos toques, de que no iré a una sesión.
- HU2: como alumno, quiero cancelar mi aviso si cambio de idea, hasta 2 horas antes.
- HU3: como profesor, quiero ver la lista de mi sesión con los avisos ya marcados y pasar lista rápidamente.
- HU4: como profesor, quiero corregir la lista dentro del plazo de corrección.
- HU5: como Dean, quiero corregir una lista fuera de plazo, con auditoría (RN5, RN6).
- HU6: como alumno, quiero ver mi historial de asistencia y mis recuperables.

## Criterios de aceptación (iniciales)

- CA1: dado un alumno matriculado en una sesión futura, cuando avisa que no irá hasta 2 h antes, entonces queda marcado como ausente con aviso.
- CA2: dado un alumno, cuando intenta avisar con menos de 2 h de antelación, entonces la app se lo impide y le indica que se lo comunique al profesor.
- CA3: dada una sesión, cuando se registra su lista, entonces cada alumno tiene un único estado (RN1).
- CA4: dada una sesión futura, cuando un profesor intenta pasar lista, entonces no puede (RN3).
- CA5: dada una sesión cancelada, cuando se consulta, entonces no admite lista ni cuenta para el porcentaje (RN13).
- CA6: dado un profesor dentro del plazo de corrección, cuando edita un estado, entonces queda registrado quién, cuándo y el valor anterior (RN6).
- CA7: dado un profesor fuera del plazo, cuando intenta editar, entonces no puede; solo el Dean o el Rector (RN5).
- CA8: dado un alumno con recuperables, cuando asiste a una sesión de recuperación, entonces su saldo baja 1 (RN20).
- CA9: dado un invitado ya registrado con una clase de prueba, cuando el Dean intenta registrar otra con el mismo correo o teléfono, entonces la app se lo impide.
- CA10: dado un invitado menor de edad, cuando el profesor marca su asistencia, entonces debe indicar el consentimiento del tutor y su contacto.

## Fuera de alcance

Reservas con cupo, check-in por QR o geolocalización, notificaciones por correo de avisos al profesor y pasar lista por sistemas externos.

## Preguntas abiertas

Ninguna.
