# Spec 007: Recuperaciones y dashboard anual

Estado: cerrada, pendiente de tu revisión. Deriva de `specs/000-vision` (RN18 a RN21, RN23 a RN30), `002`, `003` y `004`. Sin tecnología.

## Objetivo

Llevar la cuenta de las clases recuperables de cada alumno y mostrar al Dean y al Rector, en un dashboard, cómo va cada alumno durante el periodo.

## Conceptos

- **Recuperable**: derecho a asistir a una sesión extra. Se genera cuando el alumno falta a una clase suscrita con aviso a tiempo (RN23) o por concesión excepcional del Dean (RN30).
- **Saldo de recuperables**: recuperables generados menos usados, más los devueltos (RN28, RN29).
- **Recuperación**: asistencia a una sesión que no es una de sus clases matriculadas, consumiendo 1 recuperable (RN20).
- **Movimiento**: cada cambio del saldo (generado, usado, devuelto, concedido, perdido), con fecha y motivo.

## Reglas específicas

- R1: ejemplo base (RN18 a RN20): un alumno suscrito a 3 clases semanales asiste a las 3 una semana y a 2 la siguiente, habiendo avisado de la falta: tiene 1 recuperable. Al recuperarla asistiendo a una sesión de recuperación, su saldo vuelve a 0 y esa asistencia cuenta como recuperación, no como clase regular.
- R2: el alumno se apunta a una recuperación solo si su saldo menos las recuperaciones ya apuntadas es mayor que 0 (spec 003, R4).
- R3: cada movimiento del saldo queda registrado en un historial (generado, usado, devuelto, concedido por el Dean, perdido).

- R4: el dashboard muestra, por cada alumno y en apartados separados, cada uno claro y fácil de leer: (a) clases suscritas, asistidas y porcentaje (spec 004, R1); (b) ausencias con aviso y sin aviso; (c) recuperables generados, usados y saldo; (d) desglose mensual del periodo.
- R5: los recuperables sin usar caducan al cerrar el periodo: el saldo del nuevo periodo empieza en 0 y el histórico del periodo anterior se conserva (RN26).
- R6: el alumno puede apuntarse a cualquier sesión futura, de su academia o de otra, hasta 2 horas antes (RN25), con varias apuntadas a la vez mientras no superen su saldo (R2). No requiere aprobación del profesor.
- R7: el Dean (en su academia) y el Rector (en todas) pueden ajustar a mano el saldo de un alumno sumando o restando recuperables, con un motivo obligatorio; queda en el historial de movimientos (R3, RN6).

- R8: el saldo puede quedar negativo si una corrección de la lista cambia un recuperable ya gastado (RN34). El dashboard lo marca claramente para que el Dean decida si lo ajusta (R7).
- R9: la recuperación en otra academia gasta el saldo del alumno de su academia de origen, que sigue siendo su academia a todos los efectos. El profesor de la sesión la ve en su lista como recuperación, solo con el nombre. El Dean de la academia donde se recupera ve a ese alumno solo en la lista de esa sesión, sin acceso a su ficha ni a su dashboard.

## Historias de usuario

- HU1: como alumno, quiero ver mi saldo de recuperables y apuntarme a una sesión de recuperación de mi academia.
- HU2: como Dean, quiero un dashboard con la lista de cada alumno de mi academia y cómo va durante el periodo.
- HU3: como Rector, quiero el mismo dashboard con todas las academias y poder filtrar por academia.
- HU4: como Dean, quiero ver el historial de movimientos de recuperables de un alumno.
- HU5: como Dean, quiero conceder un recuperable excepcional a una falta sin aviso (RN30) y deshacerlo si me equivoco, con auditoría.

## Criterios de aceptación (iniciales)

- CA1: dado un alumno con 3 clases semanales que avisó de una falta, cuando se registra la lista, entonces su saldo sube 1.
- CA2: dado un alumno con saldo 1, cuando se apunta a una recuperación y asiste, entonces su saldo queda en 0 y el dashboard muestra 1 recuperación realizada.
- CA3: dado un alumno con saldo 0, cuando intenta apuntarse a una recuperación, entonces la app se lo impide.
- CA4: dado un alumno que falta a la recuperación sin avisar, cuando se registra la lista, entonces pierde ese recuperable (RN28).
- CA5: dado el Dean de la academia A, cuando abre el dashboard, entonces solo ve a los alumnos de A; el Rector ve todas.
- CA6: dado el profesor, cuando consulta una sesión, entonces no ve saldos ni el dashboard (spec 004, R3).
- CA7: dado un cambio de suscripción a mitad de periodo, cuando se recalcula el dashboard, entonces las semanas pasadas conservan su suscripción anterior (RN27).
- CA8: dado un alumno con saldo 2 al cerrar el periodo, cuando empieza el siguiente, entonces su saldo es 0 y el periodo cerrado conserva sus 2 recuperables caducados en el histórico.
- CA9: dado el Dean, cuando ajusta el saldo sin indicar motivo, entonces la app no lo permite; con motivo, queda registrado quién, cuándo, cuánto y por qué.
- CA10: dado el dashboard, cuando el Dean lo abre, entonces cada apartado (a, b, c, d de R4) se ve por separado, con etiquetas claras y sin tener que interpretar tablas densas.
- CA11: dado un alumno de la academia A con saldo 1, cuando se apunta a una sesión de la academia B y asiste, entonces su saldo baja a 0, el dashboard de A muestra la recuperación y el Dean de B no ve al alumno fuera de esa sesión.

## Fuera de alcance

Cupos por sesión (RN24), caducidad de recuperables dentro del periodo (RN23), pagos, y exportación (spec 006).

## Preguntas abiertas

Ninguna.
