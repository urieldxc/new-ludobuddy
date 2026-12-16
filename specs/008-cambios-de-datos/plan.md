# Spec 008: Plan

Estado: aprobado (2026-12-16). Las referencias (R, CA, HU) son de `spec.md`.

## Datos

Tabla nueva `solicitudes_cambio`:

| Columna | Contenido |
| --- | --- |
| `perfil_id` | quién pide el cambio |
| `estado` | pendiente, aprobada, rechazada o cancelada |
| `nombre`, `telefono`, `nacimiento` | valores propuestos (los tres completos) |
| `antes` | valores que había al resolverla (jsonb) |
| `motivo` | motivo del rechazo, opcional |
| `creada_en`, `resuelta_por`, `resuelta_en` | registro (R7) |

- Índice único parcial sobre `perfil_id` cuando está pendiente (R3, CA6).
- RLS de solo lectura: cada uno las suyas; el Rector todas; el Dean las de alumnos y profesores de su academia (CA4, CA7). Sin permisos de inserción ni edición: todo va por RPC.
- `perfiles` sigue sin escritura directa, como ahora (CA5).

## Operaciones en servidor (RPC `security definer`)

| RPC | Quién | Qué hace |
| --- | --- | --- |
| `solicitar_cambio(nombre, telefono, nacimiento)` | cuenta activa | Valida y crea la solicitud. Si es el Rector, aplica al momento y la guarda como aprobada (CA8). |
| `cancelar_cambio()` | quien la pidió | Pasa su pendiente a cancelada. |
| `aprobar_cambio(id)` | según la tabla de la spec | Comprueba R6 y R9, aplica a `perfiles`, guarda `antes` y escribe en `auditoria`. |
| `rechazar_cambio(id, motivo)` | igual | Marca rechazada; `perfiles` no cambia. |

- Función auxiliar nueva `puede_resolver_cambio`. No sirve `puede_gestionar`, porque allí el Rector solo gestiona Deans y aquí aprueba a cualquiera.
- Solo se aprueba si la cuenta sigue activa. El ámbito del Dean es la academia actual de la persona, no la que tenía al pedirlo.
- Validaciones: nombre no vacío; fecha válida y no futura; teléfono no vacío salvo que ya lo estuviera (las altas por CSV no lo traen); al menos un dato distinto del actual.
- Errores con código propio (`CAMBIO_PENDIENTE`, `CAMBIO_SIN_DIFERENCIAS`, `MENOR_SIN_TUTOR`) para mostrar mensajes claros.
- La mayoría de edad se calcula con la fecha de Europa/Madrid, con la misma regla que el registro.

## Interfaz

- **Mi perfil:** formulario con nombre, teléfono y fecha de nacimiento. Con una solicitud pendiente se muestran los valores propuestos y "Cancelar solicitud". Si la última se rechazó, se ve el motivo. El Rector ve "Guardar" en lugar de "Pedir cambio".
- **Personas (Dean y Rector):** sección "Cambios de datos pendientes" con cada dato modificado (actual y propuesto), "Aprobar" y "Rechazar" con motivo opcional. Se reutilizan `Tabla`, `Avatar` y `Etiqueta`.
- **Dominio** (`src/domain/cambiosDatos.ts`): validación del formulario y lista de diferencias. Las reglas se repiten en servidor, que es quien manda.

## Pruebas

- Vitest para el dominio.
- `supabase/tests/seguridad_008.sql` (termina en rollback): Rector, dos Deans, profesor y alumnos; CA1 a CA9.
- Recorrido con agent-browser en móvil y escritorio, en claro y en oscuro.

## Riesgos

- El único proyecto de Supabase es el de producción: la migración se revisa antes de `db:push`. Solo añade objetos nuevos; no modifica datos ni tablas existentes.
- La pantalla usa componentes que todavía no están en `development` (ver tareas, decisión previa).
