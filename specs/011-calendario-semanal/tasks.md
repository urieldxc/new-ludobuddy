# Spec 011: Tareas

- [x] T1 (TDD): `domain/calendario.ts` con `lunesDe`, `diasDeSemana`, `sumarDias`, `solapes` y su test (semana que cruza mes/año, domingo → lunes anterior). Cubre R1, R2, R4.
- [x] T2 (TDD): `ui/CalendarioSemanal.tsx`: rejilla, hoy destacado, navegación (anterior, Hoy, siguiente), vista de un día en móvil, bloques solapados, festivo y cancelada marcados. Cubre R1–R5, CA2, CA8.
- [x] T3 (TDD): `CalendarioClases` (clases + festivos, panel Editar/Sesiones) y conmutador "Ver como lista" en `Clases.tsx`. Cubre R6, R7, R8, CA1, CA3.
- [x] T4 (TDD): partir `asistencia/Sesiones.tsx` en `SesionesHoy`, `CalendarioSesiones` y `TablaSesiones`; `SesionesAsistencia` con el botón "Ver como lista"/"Ver calendario". Cubre R9–R13, CA4, CA5, CA6, CA7, CA9.
- [x] T5: recorrido con agent-browser (móvil y escritorio, claro y oscuro) de Clases y Pasar lista, diario y cierre. Cubre CA1–CA9.
