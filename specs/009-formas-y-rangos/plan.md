# Spec 009: Plan

Estado: aprobado (2026-12-17, junto con "adelante, haz el desarrollo"). Las referencias (R, CA, HU) son de `spec.md`.

## Datos

- Tipos nuevos: `forma_codigo` (F1, F2, Ypsilon, F3L, F4L, F5L, F3S, F4S, F5S, F3D, F4D, F5D), `rango_alumno` (novizzio, iniziato, academico, cavaliere) y `estado_ascenso` (pendiente, aprobada, rechazada, cancelada).
- `clases.forma` (nullable, para las clases existentes; `guardar_clase` la exige siempre, CA10).
- `alumno_formas (alumno_id, forma)`: formas que cursa ahora. Sin filas = F1 (así no hace falta migrar a los alumnos ni usar disparadores).
- `alumno_rangos (alumno_id, rango)`: sin fila = Novizzio.
- `propuestas_ascenso`: alumno, tipo (forma o rango), forma o rango propuesto, quién propone, estado, motivo, `antes` y `despues` (jsonb), resuelta por y cuándo (R11).
- Índice único parcial: una propuesta pendiente por alumno y destino (R10).
- RLS: las tres tablas sin permisos de escritura. El alumno lee solo sus formas y su rango; todo lo demás va por RPC (el profesor nunca lee `perfiles`).

## Transiciones (R2 a R5)

Cada forma de destino tiene un predecesor: F2←F1, Ypsilon←F2, F3L←Ypsilon, F4L←F3L, F5L←F4L, y lo mismo en S y D desde F3. Al aprobar, el destino sustituye a su predecesor. F3S y F3D no tienen predecesor: se añaden si el alumno ya cursa alguna avanzada de sable largo (terminó Ypsilon) y aún no cursa esa arma. El rango solo sube al siguiente.

## Operaciones en servidor (RPC `security definer`)

| RPC | Quién | Qué hace |
| --- | --- | --- |
| `niveles_visibles()` | todos | Alumnos con nombre, formas y rango: el profesor los de sus clases, el Dean su academia, el Rector todos, el alumno solo él. |
| `proponer_ascenso(alumno, tipo, forma, rango)` | profesor | Valida que es su alumno y que la transición es válida (R7, CA7). |
| `cancelar_ascenso(id)` | quien propuso | Pasa a cancelada. |
| `ascensos_visibles()` | profesor, Dean, Rector | Propuestas con nombre del alumno: propias, de la academia o todas. |
| `aprobar_ascenso(id)` / `rechazar_ascenso(id, motivo)` | Dean (su academia), Rector | Aplican o rechazan y escriben en `auditoria` (R8, R9, R11). |
| `ajustar_nivel(alumno, formas, rango)` | Dean (su academia), Rector | Fija directamente formas y rango, validando el conjunto, con auditoría (decisión 3). |
| `guardar_clase(..., forma)` | Dean, Rector | Se amplía con la forma obligatoria. |

La validación de transiciones se escribe una vez en SQL (`transicion_forma`) y se repite en `src/domain/formas.ts` para la interfaz.

## Interfaz

- Insignias de color (`ui/InsigniaForma.tsx`): por arma (básicas gris y ámbar, L azul, S verde, D rojo) con su rango.
- **Clases:** selector de forma obligatorio y su insignia en la lista.
- **Niveles** (nueva sección para profesor, Dean y Rector): lista de alumnos con insignias y rango; el profesor propone, el Dean y el Rector ven "Ascensos pendientes" con aprobar y rechazar, y pueden ajustar.
- **Mi perfil (alumno):** sus insignias y su rango.
- **Dashboard:** bloque "Asistencia por forma" con barra y porcentaje de cada forma (R13, R14), usando `domain/formas.ts` sobre las filas que ya recibe.

## Pruebas

Vitest para el dominio y las pantallas; `supabase/tests/seguridad_009.sql` (rollback) para CA2 a CA10 y los permisos; los tests SQL de clases se adaptan a la nueva firma; recorrido con agent-browser.

## Riesgos

Único proyecto de Supabase = producción: la migración añade objetos nuevos y una columna nullable; `guardar_clase` se sustituye por una versión con un parámetro más (se revisa antes de `db:push`).
