# Spec 004: Tareas

Estado: borrador para tu revisión. Se ejecutan tras la spec 007 (ya hecha). Cada tarea sigue TDD (rojo, verde, refactor) y termina con una entrada en `DIARIO.md`. Las referencias (R, CA, HU) son de `spec.md`.

## Alcance frente a lo ya construido

- La spec 007 ya entregó el porcentaje de asistencia (`resumenAlumno`; spec 004 R1, CA4, CA5, CA7), el "sin datos" cuando no hay sesiones contables y el dashboard del Dean y el Rector con selector de periodo. Aquí no se repite: se reutiliza.
- Falta: el seguimiento de ausencias (CA6), el apartado del alumno con su porcentaje e historial (HU1 a HU3), el detalle por alumno con rango de fechas (HU4, HU6) y la comparación entre academias del Rector (HU5).
- Fuera de alcance: alertas automáticas, predicciones, comparativas visibles para alumnos y exportación (spec 006).

## Datos y reglas (sin interfaz)

- [x] T1: dominio, seguimiento de ausencias: `seguimientoAusencias(filas, concesiones)` devuelve la lista cronológica de ausencias con "con aviso", "genera recuperable" (con aviso o concedida) y quién la concedió (RN30). Cubre CA6. Hecho si cada caso tiene su test: con aviso, sin aviso, sin aviso con concesión y concesión deshecha.
- [x] T2: dominio, rango de fechas: `filtrarPorRango(filas, desde, hasta)` y que `resumenAlumno` acepte un rango opcional dentro del periodo. Cubre HU6, CA7. Hecho si el porcentaje de un rango solo cuenta sus sesiones y el desglose mensual respeta el rango.
- [x] T3: dominio, comparativa entre academias: `compararAcademias(resumenes)` con porcentaje medio, alumnos con datos, ausencias sin aviso y saldo total por academia, sin contar a los alumnos "sin datos". Cubre HU5. Hecho si los tests pasan con una academia sin datos.
- [x] T4: RPC `seguimiento_alumno(alumno, periodo)` para el propio alumno, su Dean o el Rector: devuelve sus sesiones del periodo con estado, aviso, tipo (regular o recuperación) y concesión, sin datos de otras personas. Cubre HU1, HU2, HU4, CA1, CA3. Hecho si un alumno ajeno, un Dean de otra academia y el profesor reciben error.
- [x] T5: pruebas SQL de seguridad de la 004 (alumno, profesor, Dean A y B, Rector): CA1, CA2 (el profesor nunca recibe porcentajes ni saldo) y CA3. Hecho si pasan junto a las suites anteriores.

## Pantallas

- [x] T6: alumno, "Mi asistencia": porcentaje del periodo vigente (o "sin datos"), historial de sesiones con su estado, ausencias con cuáles dieron recuperable y sus próximas sesiones con las recuperaciones apuntadas. Cubre HU1 a HU3, CA1, CA5, CA6. Hecho si se lee bien en móvil.
- [x] T7: Dean y Rector: detalle del alumno en el dashboard con el seguimiento de ausencias, selector de periodo (también anteriores) y filtro por rango de fechas. Cubre HU4, HU6, R4, CA3, CA7. Hecho si cambiar de periodo y de rango actualiza porcentaje y seguimiento.
- [x] T8: Rector: comparativa entre academias (porcentaje medio, ausencias sin aviso y saldo) con el mismo periodo. Cubre HU5. Hecho si una academia sin alumnos con datos se muestra como "sin datos".
- [ ] T9: recorrido manual con agent-browser (alumno, Dean y Rector) en móvil y escritorio. Hecho si todos los CA tienen prueba o recorrido.

## Decisiones que necesito de ti antes de empezar

1. **Alcance:** como el dashboard de la 007 ya muestra el porcentaje, propongo que esta spec solo añada lo que falta (T1 a T9). ¿De acuerdo?
2. **"Mi asistencia" del alumno:** propongo una pantalla nueva `/mi-asistencia`, separada de "Mis clases" (avisar) y de "Recuperar". ¿Prefieres unirlas?
3. **Comparativa del Rector:** propongo una tabla simple por academia dentro del dashboard, sin gráficos. ¿Te vale?
