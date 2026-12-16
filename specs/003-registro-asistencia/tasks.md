# Spec 003: Tareas

Estado: borrador para tu revisión. Se ejecutan después del hito 2 (spec 002). Cada tarea sigue TDD (rojo, verde, refactor) y termina con una entrada en `DIARIO.md`. Los criterios (CA), reglas (R) e historias (HU) son los de `spec.md`. Las tareas de base de datos se prueban con SQL dentro de una transacción con rollback (`supabase/tests/`), y las pantallas se recorren con `agent-browser` en móvil y escritorio.

## Alcance frente a la spec 007

La spec 003 cubre avisos, lista, correcciones con auditoría e invitados. Lo que depende del saldo de recuperables se hace en la spec 007, porque el saldo se deriva de `movimientos_saldo`, que se crea allí: apuntarse a una recuperación (R4), el saldo que sube o baja (CA8), conceder un recuperable excepcional (R6) y recalcular el saldo tras una corrección (R11). En la 003 la tabla de asistencias ya admite el tipo "recuperación" y la lista guarda un único estado por alumno (RN1); la 007 se engancha ahí.

## Datos y reglas (sin interfaz)

- [x] T1: dominio, plazos: `puedePasarLista` y `puedeCorregir` según rol, hora de inicio de la sesión, estado y plazo de corrección. Una sesión futura o cancelada no admite lista (CA4, CA5); el titular y el sustituto corrigen dentro del plazo y el Dean y el Rector siempre (R5, CA7). Cubre R5, CA4, CA5, CA7. Hecho si los tests de `src/domain` pasan (incluido justo en el límite del plazo).
- [x] T2: dominio, lista: lista inicial (todos los matriculados presentes; los que avisaron, ausentes con aviso, R3), un único estado por alumno (CA3), solo un ausente con aviso genera recuperable y la lista real manda sobre el aviso (R2, R11). Cubre R1, R2, R3, R11, CA3. Hecho si los tests pasan.
- [x] T3: dominio, invitados: validar nombre, correo y teléfono (normalizados, para detectar repetidos) y exigir contacto y consentimiento del tutor si el invitado es menor al marcar su asistencia. Cubre R7, R9, CA9, CA10. Hecho si los tests pasan.
- [ ] T4: migración: tabla `config` (plazo de corrección, 24 h por defecto), `avisos`, `asistencias` (un registro por alumno y sesión, estado presente o ausente, con aviso, tipo regular o recuperación), `invitados` y `asistencia_invitados` (con consentimiento y contacto del tutor), con RLS de solo lectura: el alumno lo suyo, el Dean su academia, el Rector todo y el profesor solo por RPC. Cubre R1, R7, RN1. Hecho si las tablas existen, los tipos se regeneran y un alumno no ve las asistencias de otro.
- [ ] T5: RPC del alumno: `avisar_ausencia` y `cancelar_aviso` para una sesión suya, hasta 2 horas antes, sin sesiones canceladas o ya empezadas; si falta menos de 2 horas, error claro que le dice que lo comunique al profesor. Cubre R2, HU1, HU2, CA1, CA2. Hecho si avisar a 2 h justas funciona y a menos falla.
- [ ] T6: RPC `obtener_lista`: para el titular, el sustituto, el Dean y el Rector devuelve alumnos (solo nombre para el profesor), estado guardado o inicial, avisos e invitados de la sesión. Cubre R3, R5, R7, HU3. Hecho si el profesor ajeno falla y no recibe datos personales.
- [ ] T7: RPC `guardar_lista`: guarda el estado de cada alumno y de cada invitado en una sola operación; una sola fila por alumno (CA3); rechaza sesiones futuras o canceladas (CA4, CA5) y al titular o sustituto fuera de plazo (CA7); si cambia estados ya guardados, anota en `auditoria` quién, cuándo y el valor anterior (CA6, RN6). Cubre R5, R11, HU3 a HU5, CA3 a CA7. Hecho si cada caso de los criterios tiene su prueba.
- [ ] T8: RPC de invitados: `registrar_invitado` (Dean o Rector, con día de su clase de prueba) que impide repetir correo o teléfono (CA9), y `invitados_sin_apuntar` para el apartado "Clases de prueba sin apuntar" (R12). Cubre R7, R10, R12, CA9. Hecho si un segundo registro con el mismo correo o teléfono falla y el Dean no ve invitados de otra academia.

## Pantallas

- [ ] T9: alumno: sus próximas sesiones con el botón "Avisar de que no voy" y "Quitar aviso", el mensaje cuando falta menos de 2 horas, y su historial de asistencia. El saldo de recuperables se muestra cuando exista la 007. Cubre HU1, HU2, HU6, CA1, CA2. Hecho si avisar y quitar el aviso funciona en pocos toques desde el móvil.
- [ ] T10: profesor: sus sesiones (de hoy y las pasadas dentro del plazo), pantalla de lista con presente o ausente por alumno, avisos ya marcados, invitados con consentimiento del tutor si son menores, y guardar; indica cuando la sesión es futura, está cancelada o fuera de plazo. Cubre HU3, HU4, R3, R9, CA4, CA5, CA7, CA10. Hecho si pasar lista de una sesión pasada funciona en móvil y escritorio.
- [ ] T11: Dean y Rector: ver y corregir la lista de cualquier sesión de su ámbito aunque esté fuera de plazo, con historial de cambios; registrar invitados; y el apartado "Clases de prueba sin apuntar". Cubre HU5, R5, R7, R12, CA6, CA9. Hecho si una corrección fuera de plazo queda auditada.
- [ ] T12: pruebas SQL de seguridad y de RPC de la spec 003 (alumno, profesor titular, sustituto, profesor ajeno, Dean A y B, Rector) y recorrido manual: el alumno avisa, el profesor pasa lista y el Dean corrige. Hecho si todos los CA de la spec tienen una prueba, salvo CA8 que se prueba en la 007.

## Decisiones que necesito de ti antes de empezar

1. **Desde cuándo cuenta el plazo de corrección:** las sesiones no tienen hora de fin. Propongo que las 24 horas cuenten desde la hora de inicio de la sesión, y que el profesor pueda pasar lista desde que la sesión empieza. ¿Te parece bien?
2. **Pruebas con sesiones pasadas:** hoy todas las sesiones generadas son futuras, así que para probar la lista hace falta una sesión que ya haya empezado. Propongo crear con SQL una sesión extra de hoy en la hora ya pasada, en La orden del fuego, para las pruebas. ¿De acuerdo?
3. **Alcance:** ¿confirmas que apuntarse a una recuperación, el saldo y conceder un recuperable excepcional (R4, R6, CA8) quedan para la spec 007, como en el plan?
