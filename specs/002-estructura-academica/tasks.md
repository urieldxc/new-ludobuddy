# Spec 002: Tareas

Estado: borrador para tu revisión. Se ejecutan después del hito 1 (spec 001). Cada tarea sigue TDD (rojo, verde, refactor) y termina con una entrada en `DIARIO.md`. Los criterios (CA), reglas (R) e historias (HU) son los de `spec.md`. Cada tarea de base de datos se prueba con SQL dentro de una transacción con rollback (`supabase/tests/`), como en la spec 001. Las migraciones se aplican a la única base de datos, marcada como producción: se revisan antes de `db:push`.

## Datos y reglas (sin interfaz)

- [x] T1: dominio, generación de sesiones: dado el horario semanal de una clase (día y hora), un periodo y los festivos, devuelve las fechas y horas de sus sesiones, sin agosto y con la hora de Europa/Madrid correcta en los cambios de horario. Cubre R7, R11, CA2. Hecho si los tests de `src/domain` pasan (incluido un cambio de hora de marzo y de octubre).
- [ ] T2: dominio, suscripción: N de un alumno en una semana a partir de su historial de matrículas (`desde`/`hasta`); cambiar la matrícula afecta desde esa semana y no a las pasadas. Cubre R2, CA5. Hecho si los tests con cambios a mitad de periodo pasan.
- [ ] T3: migración: ampliar `academias` (ciudad, activa) y crear `periodos` (fechas configurables, uno activo), `clases`, `matriculas` (con `desde` y `hasta`), `sesiones` (activa, cancelada o extra; sustituto), `festivos` y `alumno_periodo` (Ludosport+ y federado por periodo, con histórico), con RLS por rol. Cubre R1, R8, R12, CA1, CA4. Hecho si las tablas existen, los tipos se regeneran y un Dean no ve ni edita la academia ajena.
- [ ] T4: RPC de academias para el Rector: crear, editar (nombre y ciudad) y desactivar; una academia no puede tener dos Deans. Cubre HU1, CA1. Hecho si solo el Rector puede y la academia nueva queda sin Dean.
- [ ] T5: RPC `guardar_clase`: el Dean crea o edita una clase de su academia (día, hora, profesor titular) y se generan sus sesiones del periodo con las reglas de la T1; si cambia el horario, se regeneran solo las futuras sin asistencia. Cubre R1, HU2, HU3, CA2, CA4. Hecho si el Dean de otra academia falla y las sesiones coinciden con las del dominio.
- [ ] T6: RPC de sesiones: cancelar (Dean y profesor titular o sustituto), crear sesión extra (Dean) y asignar sustituto puntual (Dean); una sesión con asistencia no se puede borrar, solo cancelar. Cubre R1, HU4, CA3. Hecho si borrar una sesión con asistencia falla.
- [ ] T7: RPC de festivos: el Dean añade o quita festivos de su academia y las sesiones de ese día se cancelan o se reactivan. Cubre R7, HU9. Hecho si añadir un festivo cancela las sesiones del día.
- [ ] T8: RPC de matrículas: matricular y desmatricular a un alumno en clases, y baja del alumno (reutiliza `desactivar_cuenta`): deja de aparecer en listas futuras y el historial se conserva. Cubre R2, HU5, HU7, CA5, CA6. Hecho si tras la baja no aparece en sesiones futuras y sus datos pasados siguen.
- [ ] T9: RPC de periodo: el Rector configura las fechas (Sept a Ago, agosto libre) y al empezar un periodo nuevo se renuevan las matrículas de los alumnos activos y se generan las sesiones. Cubre R9, HU8. Hecho si crear un periodo renueva matrículas y genera sesiones sin duplicar.
- [ ] T10: RPC de `alumno_periodo`: el Dean (su academia) y el Rector editan Ludosport+ y federado por periodo y se conserva el histórico. Cubre R8, HU10. Hecho si un cambio no borra el valor del periodo anterior.
- [ ] T11: RPC de cambio de academia (solo Rector): el alumno pasa a la nueva, el historial queda en la de origen y el saldo de recuperables empieza en 0 allí. Cubre R10. Hecho si el historial de la academia de origen no cambia.
- [ ] T12: vista de nombres para el profesor: de sus clases, solo nombre de los alumnos matriculados, sin datos personales ni de tutor (pendiente de la spec 001 T4). Cubre spec 001 CA6. Hecho si un profesor no puede leer nada más que el nombre.

## Carga CSV

- [ ] T13: dominio, validación del CSV de alumnos: columnas nombre, correo y nacimiento obligatorias, clases separadas por ";", teléfono opcional, tutor si es menor; resumen por fila (correo repetido, fila inválida, menor sin tutor, clase inexistente). Cubre R3, R5, R6, HU6. Hecho si los tests con un CSV válido y uno con cada error pasan. Añade `papaparse`.
- [ ] T14: función de servidor `crear-alumnos` (Edge Function): el Dean sube las filas válidas; crea cuentas ya aprobadas y matrículas y envía a cada alumno el enlace para fijar su contraseña. La clave `service_role` solo existe dentro de la función, nunca en el repo ni en el frontend; comprueba que quien llama es Dean de esa academia. Cubre R3, R4, HU6. Hecho si un Dean crea alumnos solo en su academia y las cuentas quedan activas.

## Pantallas

- [ ] T15: Rector: academias (lista, crear, editar nombre y ciudad, desactivar) y configuración del periodo. Cubre HU1, HU8, R12. Hecho si el recorrido funciona en móvil y escritorio.
- [ ] T16: Dean: clases y horarios, sesiones (cancelar, extra, sustituto) y festivos. Cubre HU2, HU3, HU4, HU9. Hecho si el recorrido funciona en móvil y escritorio.
- [ ] T17: Dean y Rector: alumnos (matrículas, suscripción, Ludosport+ y federado, baja, cambio de academia solo Rector) y carga CSV con resumen antes de importar. Cubre HU5, HU6, HU7, HU10, R10. Hecho si el recorrido funciona en móvil y escritorio.
- [ ] T18: pruebas SQL de seguridad de la spec 002 (Dean A y Dean B, profesor, alumno, Rector) y recorrido manual con `agent-browser`. Hecho si todos los CA de la spec tienen una prueba.

## Decisiones que necesito de ti antes de empezar

1. **Ciudad de la academia (R12):** la añadí a la spec. Confirma que es un campo de texto libre (Valencia, Castellón).
2. **Carga CSV (T14):** necesita desplegar una Edge Function en tu proyecto Supabase y que el envío de la invitación use el límite de correos de Supabase (unos 2 por hora con el servicio de correo incluido). Para cargar muchos alumnos haría falta configurar un servicio de correo propio. ¿Lo dejamos como aviso en v1 y lo resolvemos al desplegar?
3. **Orden:** propongo hacer primero T1 a T12 (datos y reglas) y la interfaz del Rector y del Dean (T15 a T17), y dejar el CSV (T13, T14) para el final del hito, por ser lo más costoso. ¿De acuerdo?
