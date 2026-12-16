# Spec 007: Tareas

Estado: borrador para tu revisión. Se ejecutan tras la spec 003 (ya hecha) y antes de la 004. Cada tarea sigue TDD (rojo, verde, refactor) y termina con una entrada en `DIARIO.md`. Las referencias (R, CA, HU) son de `spec.md`; las de la 003 se indican como "003 R4", etc.

## Alcance frente a las specs 003 y 004

- Esta spec añade el saldo (derivado de `movimientos_saldo`), apuntarse a recuperaciones, el ajuste manual y el dashboard. También cubre lo que la 003 dejó pendiente: 003 R4, R6 y CA8.
- El apartado (a) del dashboard (suscritas, asistidas, porcentaje) usa la regla de la spec 004, R1. Se implementa aquí como función de dominio reutilizable y la 004 añade las vistas del alumno.
- Fuera de alcance: cupos, caducidad dentro del periodo, pagos y exportación (spec 006).

## Datos y reglas (sin interfaz)

- [ ] T1: dominio, saldo: `calcularSaldo(movimientos)` (generado, concedido, devuelto suman; usado, perdido restan), el saldo puede ser negativo (R8) y los movimientos de otro periodo no cuentan (R5). Incluye el caso del ejemplo (3 clases, 1 aviso, 1 recuperación, saldo 0). Cubre R1, R3, R5, R8, CA1, CA2, CA8. Hecho si los tests pasan sin red.
- [ ] T2: dominio, movimientos desde una lista: dada la asistencia guardada, qué movimientos corresponden (ausente con aviso a clase regular: generado; presente en recuperación: usado; ausente sin aviso en recuperación: perdido; ausente con aviso en recuperación: devuelto) y cómo se recalculan al corregir una lista (diferencia entre lo anterior y lo nuevo, RN34). Cubre R1, R8, CA1, CA2, CA4. Hecho si cada caso tiene su test y corregir dos veces el mismo dato no duplica movimientos.
- [ ] T3: dominio, apuntarse: `puedeApuntarse({saldo, apuntadas, sesion, ahora})` con saldo menos apuntadas mayor que 0, hasta 2 horas antes inclusive, sesión activa, de cualquier academia y que no sea de sus clases matriculadas. Cubre R2, R6, CA3. Hecho si los tests pasan.
- [ ] T4: dominio, dashboard: agregar por alumno y periodo (a) suscritas, asistidas y porcentaje usando `suscripcionPorSemana` (semanas pasadas conservan su suscripción, RN27), (b) ausencias con y sin aviso, (c) generados, usados, saldo y recuperaciones realizadas, (d) desglose mensual, con agosto libre. Cubre R4, CA7, CA10. Hecho si los tests pasan con cambio de suscripción a mitad de periodo.
- [ ] T5: migración: tablas `movimientos_saldo` (alumno, periodo, tipo, cantidad, motivo, sesión opcional, creado_por, fecha) e `inscripciones_recuperacion` (alumno, sesión, único por pareja), con RLS de solo lectura (alumno lo suyo, Dean su academia, Rector todo, profesor nada: CA6). Cubre R3, CA5, CA6. Hecho si el profesor no lee ninguna de las dos y los tipos se regeneran.
- [ ] T6: RPC `apuntarse_recuperacion` y `desapuntarse_recuperacion` (desapuntarse hasta 2 horas antes), con validación en servidor de saldo, plazo y sesión no matriculada (de su academia o de otra). Cubre R2, R6, HU1, CA3. Hecho si apuntarse con saldo 0 falla y con saldo 1 funciona una vez.
- [ ] T7: ampliar `guardar_lista` (spec 003) para escribir y recalcular `movimientos_saldo` en la misma operación, y para marcar la asistencia como recuperación cuando el alumno estaba apuntado. Mantiene la auditoría. Cubre R1, R8, CA1, CA2, CA4. Hecho si las pruebas de la 003 siguen en verde y los casos CA1, CA2 y CA4 pasan, incluida una corrección que deja el saldo en negativo.
- [ ] T8: RPC `ajustar_saldo` (Dean de su academia y Rector) con cantidad positiva o negativa y motivo obligatorio, y `conceder_recuperable` / `deshacer_concesion` para una falta sin aviso, ambos con auditoría. Cubre R7, HU5, CA9. Hecho si sin motivo falla, un Dean de otra academia falla y la concesión se puede deshacer.
- [ ] T9: cierre de periodo sin tarea programada: el saldo se calcula solo con los movimientos del periodo, y el histórico del periodo anterior se conserva con sus recuperables caducados. Función `saldo_alumno(alumno, periodo)` y vista de histórico. Cubre R5, CA8. Hecho si con saldo 2 en un periodo, el siguiente empieza en 0 y el anterior sigue mostrando 2.
- [ ] T10: RPC `dashboard_academia(periodo, academia)` que devuelve por alumno los datos de R4 (a a d), limitada a la academia del Dean o, para el Rector, a la elegida o a todas; nunca disponible para el profesor. Cubre R4, HU2, HU3, CA5, CA6. Hecho si el Dean A no ve a nadie de B y el profesor recibe error.

## Pantallas

- [ ] T11: alumno: su saldo, sesiones futuras de su academia y de otras (con la academia y la ciudad visibles) donde puede apuntarse (con el botón deshabilitado y el motivo si no puede), sus recuperaciones apuntadas y el historial de movimientos. Cubre HU1, R2, R6, CA3. Hecho si apuntarse y desapuntarse funciona en pocos toques en móvil.
- [ ] T12: dashboard del Dean y del Rector (con filtro por academia y por periodo): lista de alumnos y, al abrir uno, cuatro apartados separados con etiquetas claras (porcentaje, ausencias, recuperables, desglose mensual); saldo negativo marcado en rojo con aviso. Cubre R4, R8, HU2, HU3, CA10. Hecho si se lee bien en móvil y escritorio, sin tablas densas.
- [ ] T13: historial de movimientos de un alumno y formularios de ajuste manual y de concesión excepcional (con motivo obligatorio y deshacer). Cubre R3, R7, HU4, HU5, CA9. Hecho si un ajuste queda en el historial con quién, cuándo, cuánto y por qué.
- [ ] T14: pruebas SQL de seguridad y RPC de la spec 007 (alumno, profesor, Dean A y B, Rector) y recorrido manual: el alumno avisa, el profesor pasa lista y el saldo sube; el alumno se apunta, asiste y el saldo vuelve a 0; el Dean ajusta. Hecho si todos los CA tienen prueba.

## Decisiones que necesito de ti antes de empezar

1. **Periodo de un movimiento:** propongo que cada movimiento pertenezca al periodo de la sesión que lo origina (no al de la fecha en que se registra). Así corregir una lista del periodo cerrado no mezcla saldos. ¿De acuerdo?
2. **Devuelto:** la spec lista "devuelto" (RN28) pero no dice cuándo. Propongo: si el alumno avisa a tiempo de que no irá a una recuperación a la que estaba apuntado, recupera el recuperable. ¿Es correcto?
3. **Sesiones de recuperación:** la spec no distingue sesiones "de recuperación". Propongo que sea cualquier sesión futura de cualquier academia que no sea de sus clases matriculadas (R6), sin crear un tipo nuevo. ¿Te vale?
4. **Orden con la 004:** el dashboard necesita el porcentaje de la 004 R1. Propongo implementarlo aquí como función de dominio (T4) y dejar las vistas del alumno para la 004. ¿De acuerdo?
5. **Historial para el Dean:** la auditoría de la 003 solo la lee el Rector. Propongo abrir su lectura al Dean para su academia, ya que el historial de movimientos (HU4) lo necesita. ¿De acuerdo?

## Recuperar en otras academias (R9, CA11)

- T5 y T6: la lectura de sesiones ajenas se hace por RPC (`sesiones_recuperables`), no por RLS: el alumno solo recibe fecha, hora, clase, academia y ciudad de sesiones futuras activas, nunca datos de otras personas.
- T7: `obtener_lista` y `guardar_lista` deben incluir a los alumnos apuntados de otras academias como "recuperación" (solo nombre para el profesor), y el Dean de la academia anfitriona no puede abrir su ficha. El movimiento de saldo se registra en la academia de origen del alumno.
- T10: el dashboard de la academia de origen cuenta las recuperaciones hechas fuera; el Dean anfitrión no ve a ese alumno.
- T14: añadir la prueba del CA11 (alumno de A recupera en B; el Dean de B solo lo ve en la lista de la sesión).
