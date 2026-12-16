# Spec 000: Visión general

Estado: revisada con las demás specs; cerrada salvo RN29 (provisional).

## Objetivo

App web responsive para las clases de **Ludosport**: registrar la asistencia de alumnos, controlar sus clases recuperables, hacer visible el seguimiento de sus ausencias y generar reportes exportables.

Principios de uso:

- Al alumno le debe resultar muy fácil avisar de que no irá a una sesión.
- Al profesor le debe resultar muy fácil pasar lista y exportar las asistencias a CSV o PDF.
- El Dean (su academia) y el Rector (todas) ven en un dashboard el acumulado de clases de cada alumno durante el año, incluidas las recuperables.

## Roles

- **Rector**: superadministrador. Aprueba a los Deans; acceso a todo.
- **Dean**: administrador de una academia. Aprueba profesores y alumnos, gestiona clases y horarios de su academia, y corrige registros fuera de plazo.
- **Profesor**: pasa lista de sus clases y corrige registros dentro del plazo.
- **Alumno**: consulta su propia asistencia, avisa de que no irá y se apunta a sesiones de recuperación.

## Reglas de negocio

- RN1: un alumno tiene un único registro por sesión de clase (clase + fecha + horario).
- RN2: estados: presente y ausente. Un ausente puede llevar la marca "con aviso" (RN25), que es lo que genera recuperable (RN23). No hay estados "tarde" ni "justificado" (spec 003, R1).
- RN3: no se registra asistencia en sesiones futuras.
- RN4: eliminada (no hay alerta de ausencias consecutivas; ver RN11).
- RN5: el profesor corrige un registro dentro del **plazo de corrección** (24 h por defecto, **configurable**). Pasado el plazo, solo el Dean (o el Rector) corrige.
- RN6: toda corrección queda auditada: quién, cuándo y valor anterior.
- RN7: una academia tiene exactamente un Dean; un Dean administra una sola academia.
- RN8: autoregistro con aprobación jerárquica: el Dean aprueba profesores y alumnos de su academia; el Rector aprueba Deans; el primer Rector se crea en la instalación. Las cuentas quedan pendientes hasta ser aprobadas.
- RN9: el autoregistro pide nombre, correo, teléfono, contraseña, fecha de nacimiento, rol (Dean, profesor o alumno; nunca Rector) y academia (la persona la elige).
- RN10: si el alumno es menor de 18 años, se exige nombre y contacto de un tutor y se registra el consentimiento.
- RN11: no hay alertas por ausencias consecutivas. Las ausencias (con y sin aviso) se van apuntando y son visibles en el apartado correspondiente de cada alumno, del Dean y del Rector.
- RN30: el Dean puede conceder un recuperable de forma excepcional a una falta sin aviso; queda auditado (RN6).
- RN31: el Dean o el Rector registran de antemano a los invitados a clase de prueba gratuita (nombre, correo, teléfono y día). Aparecen como extras en la lista de esa sesión; cada invitado dispone de una única clase de prueba y no entra en porcentajes.
- RN12: cada clase tiene un calendario de horarios semanales; las sesiones se generan automáticamente a partir de él.
- RN13: una sesión cancelada o festiva no cuenta para el porcentaje. El profesor puede cancelar sus propias sesiones y el Dean puede revertirlo; el Dean también puede añadir sesiones extra.
- RN14: al darse de baja, el alumno pasa a inactivo y se conserva su historial. Un cambio de academia no borra nada.
- RN15: 5 años después de la baja se anonimizan los datos personales del alumno, conservando las estadísticas.
- RN16: el profesor ve y exporta solo nombre y asistencia de sus sesiones. El Dean (su academia) y el Rector (todas) ven y exportan todos los datos de los alumnos de su ámbito, incluidos fecha de nacimiento y tutor (spec 006, R1).
- RN32: de cada alumno se guardan además su teléfono, si ha pagado Ludosport+ y si está federado, estos dos últimos por periodo y editables por Dean y Rector.
- RN17: el Dean puede dar de alta alumnos de golpe subiendo un CSV (además del autoregistro con aprobación).

- RN18: cada alumno tiene una suscripción con N clases semanales (por ejemplo 3).
- RN19: las clases suscritas a las que el alumno no asiste generan clases recuperables solo si avisó a tiempo (RN23): 3 suscritas, avisa de 1 y asiste a 2: 1 recuperable. El saldo de recuperables se acumula.
- RN20: asistir a una sesión de recuperación consume 1 recuperable (saldo -1) y se registra como "recuperación", no como clase regular. Con saldo 0 no hay nada que recuperar.
- RN21: el dashboard de Dean y Rector lista a cada alumno con su evolución anual: clases suscritas, asistidas, recuperables pendientes y recuperaciones realizadas. El Dean solo ve su academia; el Rector ve todas.
- RN22: el alumno avisa de forma rápida desde su móvil de que no irá a una sesión; el profesor ve esos avisos, pasa la lista real y puede exportar a CSV o PDF. La lista real del profesor es la que cuenta.
- RN23: una clase suscrita a la que el alumno no asiste suma 1 recuperable **solo si avisó a tiempo** (ver RN25). Sin aviso a tiempo, la falta no es recuperable. Los recuperables no caducan durante el periodo.
- RN24: el alumno puede recuperar en cualquier sesión de su academia o de otra academia. No hay cupo máximo por sesión en v1.
- RN25: el alumno puede avisar de que no irá, o retirar su aviso, hasta 2 horas antes del inicio de la sesión. Pasado ese plazo solo puede cambiarlo el profesor.
- RN26: el periodo anual (dashboard y suscripciones) va de septiembre a agosto, con agosto libre (sin sesiones). El Rector puede configurar las fechas del periodo.

- RN27: el Dean puede cambiar las N clases semanales de un alumno a mitad de periodo; el cambio rige desde esa semana y no altera semanas pasadas.
- RN28: si el alumno falta a una sesión de recuperación y avisó a tiempo (RN25), el recuperable se le devuelve; si no avisó, se pierde.
- RN29 (provisional): si el profesor o el Dean cancelan una sesión de recuperación, el recuperable se devuelve al alumno.

- RN33: al empezar un periodo nuevo, las matrículas y suscripciones de los alumnos activos se renuevan solas; el Dean ajusta las que haga falta (RN27). Las sesiones del nuevo periodo se generan a partir del horario de cada clase.
- RN34: si una corrección de la lista (profesor dentro de plazo, o Dean o Rector fuera de plazo) cambia un recuperable que el alumno ya gastó, el saldo puede quedar negativo. Se muestra tal cual en el dashboard y el Dean decide si lo ajusta (RN6).
- RN35: toda la app usa una única zona horaria, Europa/Madrid, para horarios, plazos y festivos.
- RN37: los datos de los invitados a clase de prueba que no llegan a apuntarse se conservan en un apartado "Clases de prueba sin apuntar", visible para el Dean (su academia) y el Rector (todas); no se anonimizan automáticamente.
- RN36: el Rector puede cambiar a un alumno de academia. El historial queda en la academia de origen y el saldo de recuperables se reinicia en la nueva.

Aclaración de RN22/RN25: el alumno **avisa de que no irá** (no confirma que irá). Por defecto se asume que asistirá a sus sesiones suscritas; el aviso se hace hasta 2 horas antes y es lo que da derecho al recuperable.

## Restricciones técnicas (decididas por el usuario)

Frontend React + Vite; backend Supabase (base de datos, autenticación y reglas de acceso). El detalle se fija en `plan.md` de cada spec; no se especifica tecnología dentro de las specs funcionales.

## Configuración

Son configurables el plazo de corrección del profesor (RN5) y las fechas del periodo anual, por el Rector (RN26). El plazo de aviso de 2 horas (RN25) es fijo en v1, pero se aísla como constante para poder configurarlo luego.

El resto de valores (mayoría de edad en 18, plazo de aviso de 2 horas) quedan fijos en v1; se diseñan como constantes aisladas en un único lugar para poder hacerlos configurables más adelante sin reescribir lógica.

## Alcance v1

Gestión de alumnos y clases (incluida la carga masiva por CSV), calendario de sesiones, pasar lista, porcentajes, seguimiento visible de ausencias, recuperaciones y dashboard, clases de prueba gratuitas y reportes exportables (CSV/PDF).

## No funcionales

Interfaz solo en español, término "Academia". Hasta ~500 usuarios: un servidor sencillo basta. Acceso restringido a datos de menores.

## Fuera de alcance (v1)

App móvil nativa, alertas automáticas de ausencias, notificaciones por correo/SMS/WhatsApp e interfaz multi-idioma.

## Mapa de specs

001 autenticación y roles · 002 estructura académica (academias, clases, horarios, matrícula, suscripciones) · 003 registro de asistencia (pasar lista, aviso del alumno e invitados de prueba) · 004 consulta, porcentajes y seguimiento de ausencias · 005 eliminada (sin alertas) · 006 reportes exportables (CSV/PDF) · 007 recuperaciones y dashboard anual.

## Preguntas abiertas

- Confirmar RN29 (provisional): una recuperación cancelada por el profesor o el Dean devuelve el recuperable.
- Los detalles finos (formato del CSV, diseño del PDF, mensajes) se resuelven en la spec de cada funcionalidad.
