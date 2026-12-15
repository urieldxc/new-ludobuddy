# Diario de cambios

Una o dos líneas por entrada, la más reciente arriba. Formato: `AAAA-MM-DD · tipo · qué cambió (spec/archivo)`.
Tipos: `regla`, `impl`, `decisión`, `fix`.

- 2026-12-16 · fix · .prettierignore ignora supabase/config.jsonc y supabase/.temp para que format:check pase.
- 2026-12-15 · impl · Spec 001 T2 (registro.ts con TDD, 28 tests) y T3-T6 (migración auth_rls_rpc aplicada: trigger de alta, RLS, RPC aprobar/rechazar/desactivar/reactivar/volver_a_solicitar); T7 script supabase/seed/primer_rector.sql; pruebas SQL en supabase/tests/seguridad_001.sql aún sin ejecutar.
- 2026-12-15 · impl · UI de acceso (T9/T10, borrador): login, registro con tutor, recuperar, estado de cuenta, personas, academias y rutas por rol; diseño con hoja de luz por rol (frontend-design), revisado en móvil y escritorio con agent-browser.
- 2026-12-15 · regla · Spec 001 R7 + T12: todos los roles pueden tener imagen de perfil (avatar circular, iniciales por defecto); detalles abiertos (tamaño, formatos, visibilidad).
- 2026-12-15 · impl · Spec 001 T1 hecha: migración perfiles_tutores_roles aplicada a producción (academias mínima, perfiles, tutores, rol_actual/academia_actual, RLS sin políticas); tipos regenerados; db:push ahora usa --remote.
- 2026-12-15 · regla · Ramas: main, integration, development; cada feature sale de development, se valida en integration y luego pasa a main (CLAUDE.md).
- 2026-12-15 · regla · frontend-design es de uso obligatorio siempre al crear la UI (además de agent-browser); corregido en CLAUDE.md. Remoto origin = urieldxc/new-ludobuddy.
- 2026-12-15 · decisión · Instaladas skills agent-browser (uso SIEMPRE al crear la UI), frontend-design y vercel-react-best-practices en .claude/skills; regla anotada en CLAUDE.md.
- 2026-12-15 · fix · supabase pasa a devDependency y db:types usa --remote; tipos.ts regenerado tras quedar vacío por un fallo del script (package.json, src/lib/supabase/tipos.ts).
- 2026-12-15 · impl · Hito 0 completo (T8-T9): supabase init + link a qrunykeagidnlfoopqtw, supabase/migrations, tipos generados (db:types), cliente tipado, scripts db:*; primer commit hecho.
- 2026-12-15 · impl · Hito 0 T7: .env.local y .env.example, @supabase/supabase-js, src/lib/supabase (config validada, rechaza service_role); proyecto responde (auth health 200); 17 tests.
- 2026-12-15 · impl · Hito 0 T1-T6: git, Vite+React+TS, Tailwind 4 + HeroUI 3, oxlint+Prettier, Vitest; src/domain/constantes.ts (esMenorDeEdad) y src/lib/tiempo (instanteMadrid, puedeAvisar) con 13 tests. Pendiente T7-T9 (Supabase).
- 2026-12-15 · decisión · Plan técnico aprobado: specs/plan.md (React+Vite+TS, HeroUI+Tailwind, Supabase nube sin Docker, reglas en RPC, saldo derivado de movimientos, RLS); borradores de tasks en specs/hito-0-base y specs/001-autenticacion-roles; CLAUDE.md actualizado.
- 2026-12-15 · regla · Revisión cerrada: zona Europa/Madrid (RN35); invitados sin apuntar se conservan en un apartado (RN37, 003 R12); profesor exporta cualquier periodo de sus clases; comparativo del Rector definido (006 R3, R9, R10).
- 2026-12-15 · regla · Revisión: RN33-RN36 (matrículas se renuevan solas, saldo negativo permitido y visible, zona horaria única, cambio de academia por el Rector); 002 R9-R11, 003 R11, 007 R8.
- 2026-12-15 · decisión · Revisión de specs: corregidos textos obsoletos en 000 (RN9, RN13, RN19, RN25, configuración, mapa) y matriz de permisos de 001 ampliada (Rector corrige fuera de plazo, recuperables, invitados, Ludosport+/federado, exportar). Pendientes de decisión: ver respuesta al usuario.
- 2026-12-15 · regla · 006 cerrada; RN16 revisada (profesor solo nombre y asistencia; Dean/Rector todo incl. tutor), RN32 nuevo: teléfono, Ludosport+ y federado por periodo; 001 y 002 ajustadas.
- 2026-12-15 · regla · 006: reportes configurables por ámbito y rango, exportan también Ludosport+/federación y otros datos (R1 a redefinir, RN16 a revisar); alumno no exporta; PDF con logo; sin guardar reportes.
- 2026-12-15 · regla · Creado specs/006-reportes-exportables/spec.md (borrador): R1-R4, HU1-HU4, CA1-CA6 y preguntas abiertas.
- 2026-12-15 · regla · 007 cerrada: dashboard con 4 apartados (suscritas/%, ausencias con/sin aviso, recuperables, mensual); recuperables caducan al cerrar periodo; apuntarse a cualquier sesión futura; Dean/Rector ajustan saldo con motivo (R4-R7).
- 2026-12-15 · regla · Creado specs/007-recuperaciones-dashboard/spec.md (borrador): saldo y movimientos de recuperables, dashboard Dean/Rector, HU1-HU5, CA1-CA7.
- 2026-12-15 · regla · 004 cerrada: % = presentes/sesiones suscritas contables (ausencias restan, recuperaciones aparte); alumno ve % + ausencias/recuperables + próximas sesiones; profesor solo la lista; periodos pasados solo Dean/Rector (R1-R4).
- 2026-12-15 · regla · Creado specs/004-consulta-porcentajes/spec.md (borrador): HU1-HU6, CA1-CA7 y preguntas abiertas.
- 2026-12-15 · regla · 003 cerrada: invitados de prueba los registra el Dean/Rector (nombre, correo, teléfono, día) y el profesor marca asistencia y consentimiento del tutor si es menor (R7, R9, R10).
- 2026-12-15 · regla · Sin alertas de 3 ausencias (RN11 cambia; spec 005 eliminada, seguimiento visible); Dean concede recuperable excepcional (RN30); invitados a clase de prueba gratuita única como extras (RN31, 003 R6-R8).
- 2026-12-15 · regla · 003 R1-R5: solo presente/ausente (ausente con aviso da recuperable); se elimina tarde/justificado (000 RN2 cambia, RN4 a redefinir); alumno se apunta a recuperaciones; Dean/titular/sustituto pasan lista.
- 2026-12-15 · regla · Creado specs/003-registro-asistencia/spec.md (borrador): HU1-HU6, CA1-CA8 y preguntas abiertas.
- 2026-12-15 · regla · 002 cerrada: columnas CSV, validación previa por fila, festivos por academia (R5-R7, HU9).
- 2026-12-15 · regla · 002 R1-R4: clase = grupo con día/hora fijos y titular + sustituto puntual; suscripción = N clases fijas matriculadas; CSV crea cuentas aprobadas con invitación por correo (001 ajustada).
- 2026-12-15 · regla · Creado specs/002-estructura-academica/spec.md (borrador): conceptos, HU1-HU8, CA1-CA6 y preguntas abiertas.
- 2026-12-15 · regla · 001 cerrada: contraseña 8+ y sesión 30 días (R5); alumno declara consentimiento del tutor y el Dean lo verifica (R6).
- 2026-12-15 · regla · 001: login con correo y contraseña, rechazo reintentable, tutor sin cuenta, cuentas desactivables (R1-R4).
- 2026-12-15 · regla · Creado specs/001-autenticacion-roles/spec.md (borrador): HU, matriz de permisos por rol, CA1-CA7 y preguntas abiertas.
- 2026-12-15 · regla · 000-vision: el alumno AVISA de que no irá (hasta 2 h antes) y eso da el recuperable; asistencia por defecto. RN29 provisional: recuperación cancelada devuelve el saldo.
- 2026-12-15 · regla · 000-vision RN27-RN28: Dean cambia suscripción desde esa semana; falta a recuperación con aviso devuelve el recuperable, sin aviso lo pierde.
- 2026-12-15 · regla · 000-vision RN23-RN26: recuperable solo si avisa hasta 2 h antes; sin cupo en v1; periodo sept-ago (agosto libre) configurable por el Rector. Pendiente aclarar si el alumno avisa que falta o confirma que va.
- 2026-12-15 · regla · 000-vision RN22-RN24: alumno confirma si irá (aviso previo), toda falta suma recuperable, no caducan en el año, se recupera en cualquier sesión de su academia.
- 2026-12-15 · decisión · Contexto Ludosport; stack React+Vite+Supabase (CLAUDE.md). 000-vision RN18-RN22: suscripción semanal, clases recuperables, dashboard anual Dean/Rector, confirmación del alumno, export CSV/PDF; nueva spec 007.
- 2026-12-15 · regla · 000-vision cerrada: carga CSV de alumnos entra en v1 (RN17); reportes solo nombre y asistencia (RN16).
- 2026-12-15 · regla · 000-vision: fuera de v1 (app nativa, notificaciones externas, multi-idioma); profesor cancela sesiones; baja = inactivo; anonimizar a 5 años (RN13-RN15).
- 2026-12-15 · regla · 000-vision cerrada casi: aprobación jerárquica, autoregistro con academia, tutor si <18, sesiones por calendario (RN1 por sesión), corrección por Dean con auditoría, solo el plazo de corrección es configurable.
- 2026-12-15 · regla · 000-vision: un Dean por academia, autoregistro con aprobación, alerta a 3 ausencias (profesor y Dean, en app), hay menores (RN6-RN9).
- 2026-12-15 · regla · Creado specs/000-vision/spec.md (borrador): roles Rector/Dean/Profesor/Alumno, web responsive, alcance v1 con alertas y reportes.
- 2026-12-15 · impl · Hook Stop que exige actualizar DIARIO.md si hay archivos más nuevos (.claude/settings.json, .claude/hooks/diario-check.ps1).
- 2026-12-15 · decisión · Adoptado flujo Spec-Driven y este diario (CLAUDE.md).
