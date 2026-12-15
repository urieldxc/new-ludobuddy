# Spec 002: Estructura académica

Estado: cerrada, pendiente de tu revisión. Deriva de `specs/000-vision` (RN7, RN12, RN13, RN14, RN17, RN18, RN26, RN27) y `specs/001-autenticacion-roles`. Sin tecnología.

## Objetivo

Definir qué existe en Ludosport dentro de la app: academias, clases con su horario semanal, las sesiones que se generan, los profesores asignados y los alumnos matriculados con su suscripción semanal. Es la base sobre la que se pasa lista (003) y se calculan recuperables (007).

## Conceptos

- **Academia**: unidad que administra un Dean (RN7). La crea el Rector.
- **Clase**: grupo con un profesor, un horario semanal y alumnos, dentro de una academia.
- **Sesión**: una ocurrencia concreta de una clase en una fecha y hora, generada a partir del horario (RN12). Puede estar activa, cancelada o ser extra (RN13).
- **Matrícula**: relación de un alumno con una o más clases.
- **Suscripción**: número de clases semanales (N) que tiene contratadas un alumno (RN18).
- **Periodo**: septiembre a agosto, agosto libre, configurable por el Rector (RN26).

## Reglas específicas

- R1: una clase es un grupo con día y hora fijos dentro de una academia, con un profesor titular. El Dean puede asignar un sustituto puntual a una sesión concreta.
- R2: la suscripción semanal de un alumno son las N clases fijas en las que está matriculado (p. ej. lunes, miércoles y viernes). Faltar a una de ellas es una falta de clase suscrita (RN19, RN23). N es el número de clases matriculadas; cambiar la matrícula cambia N desde esa semana (RN27).
- R3: la carga CSV crea cuentas de alumno ya aprobadas y envía a cada uno un enlace para fijar su contraseña; no pasan por la aprobación del Dean.
- R4: los correos transaccionales (invitación del CSV y recuperación de contraseña) están permitidos; no hay alertas ni otras notificaciones por correo en v1 (spec 000).

- R5: columnas del CSV de alumnos: nombre, correo y fecha de nacimiento (obligatorias); clases a matricular (nombres separados por ";"); y, si el alumno es menor de 18, nombre y contacto del tutor y consentimiento.
- R6: antes de importar, la app valida el CSV y muestra un resumen por fila (correos repetidos, filas inválidas, menores sin tutor, clases inexistentes). Solo se importan las filas válidas tras la confirmación del Dean.
- R7: el Dean define los festivos de su academia; las sesiones de ese día se cancelan automáticamente (RN13), además de las cancelaciones puntuales.

- R8: de cada alumno se guardan también teléfono, Ludosport+ (pagado o no) y federado (sí o no). Estos dos últimos son por periodo, los editan el Dean (su academia) y el Rector, y conservan su histórico (RN32). La columna de teléfono del CSV es opcional.

- R9: al empezar un periodo nuevo, las matrículas de los alumnos activos se renuevan solas y el Dean las ajusta (RN33). Las sesiones del nuevo periodo se generan automáticamente.
- R10: el Rector puede cambiar a un alumno de academia; el historial queda en la de origen y el saldo de recuperables se reinicia en la nueva (RN36).
- R11: todos los horarios, plazos y festivos usan la zona horaria única de la app, Europa/Madrid (RN35).

- R12: una academia tiene nombre y ciudad (p. ej. "La orden del fuego", Valencia). La ciudad la define el Rector al crearla o editarla y se muestra junto al nombre.

## Historias de usuario

- HU1: como Rector, quiero crear, editar y desactivar academias y asignarles un Dean.
- HU2: como Dean, quiero crear y editar las clases de mi academia con su horario semanal y su profesor.
- HU3: como Dean, quiero que las sesiones se generen solas para todo el periodo a partir del horario.
- HU4: como Dean o profesor, quiero cancelar una sesión (festivo, imprevisto) y el Dean, añadir sesiones extra (RN13).
- HU5: como Dean, quiero matricular alumnos en clases y fijar o cambiar su suscripción semanal (RN27).
- HU6: como Dean, quiero dar de alta alumnos subiendo un CSV, revisando los errores antes de importar (RN17, R5, R6).
- HU10: como Dean o Rector, quiero marcar por periodo si un alumno ha pagado Ludosport+ y si está federado (R8).
- HU9: como Dean, quiero marcar festivos de mi academia para que se cancelen las sesiones de ese día (R7).
- HU7: como Dean, quiero dar de baja a un alumno sin perder su historial (RN14).
- HU8: como Rector, quiero configurar las fechas del periodo anual (RN26).

## Criterios de aceptación (iniciales)

- CA1: dado el Rector, cuando crea una academia, entonces queda sin Dean hasta que se apruebe o asigne uno; una academia no puede tener dos Deans (RN7).
- CA2: dada una clase con horario semanal, cuando se guarda, entonces se generan todas sus sesiones del periodo excepto agosto.
- CA3: dada una sesión con asistencia ya registrada, cuando se intenta borrar, entonces solo se permite cancelarla, no borrarla.
- CA4: dado el Dean de la academia A, cuando intenta editar una clase de la academia B, entonces el sistema se lo impide.
- CA5: dada una nueva suscripción semanal, cuando el Dean la cambia a mitad de periodo, entonces rige desde esa semana y no altera semanas pasadas (RN27).
- CA6: dada una baja, cuando el Dean desactiva al alumno, entonces deja de aparecer en listas futuras y su historial se conserva (RN14).

## Fuera de alcance

Cobros, pasarela de pago y facturación (solo se guarda el indicador de Ludosport+ pagado, R8), reservas con cupo (RN24), importación de profesores o clases por CSV, y gestión de salas o ubicaciones físicas.

## Preguntas abiertas

Ninguna.
