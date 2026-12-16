# Spec 008: Tareas

Estado: aprobadas (2026-12-16). Cada tarea sigue TDD (rojo, verde, refactor) y termina con una entrada en `DIARIO.md`. Las referencias (R, CA, HU) son de `spec.md`; el diseño está en `plan.md`.

## Antes de empezar

La rama `feature/008-cambios-de-datos` debería salir de `development`, pero las pantallas usan la tabla y el modo oscuro, que solo están en `feature/ui-modo-oscuro`. Propongo fusionar antes esa rama (incluye el nuevo estilo) en `development`.

## Tareas

- [x] T1: dominio `cambiosDatos.ts`: validación de nombre, teléfono y fecha, y lista de diferencias entre lo actual y lo propuesto. Cubre R1, R4, CA1. Hecho si los tests incluyen teléfono vacío previo, fecha futura y envío sin cambios.
- [x] T2: migración con `solicitudes_cambio`, índice de una sola pendiente, RLS de lectura y permisos; regenerar tipos. Cubre R3, R7, CA4, CA6, CA7. Hecho si nadie puede escribir en la tabla directamente.
- [x] T3: RPC `solicitar_cambio` y `cancelar_cambio`, con aplicación inmediata para el Rector. Cubre R2, R3, CA1, CA5, CA6, CA8. Hecho si el perfil no cambia al pedir, salvo el del Rector.
- [x] T4: RPC `aprobar_cambio` y `rechazar_cambio` con `puede_resolver_cambio`. Cubre HU2, HU3, R5, R6, R9, CA2, CA3, CA4, CA9. Hecho si cada rol solo resuelve lo suyo y queda en `auditoria`.
- [x] T5: pruebas SQL `supabase/tests/seguridad_008.sql`. Cubre CA1 a CA9. Hecho si pasan junto a las suites anteriores.
- [x] T6: Mi perfil: formulario, solicitud pendiente, cancelación y motivo de rechazo. Cubre HU1, CA1, CA3, CA8, R8. Hecho si funciona en móvil y escritorio.
- [x] T7: Personas: cambios pendientes con actual y propuesto, aprobar y rechazar. Cubre HU2, HU3, R4, R5, CA2, CA3, CA9. Hecho si el Dean no ve solicitudes ajenas.
- [x] T8: recorrido con agent-browser (alumno, Dean y Rector) en claro y oscuro. Hecho si todos los CA tienen prueba o recorrido. (Recorrido real de alumno y Dean; el Rector (HU3, CA8) queda cubierto por `seguridad_008.sql` y los tests de componente.)
