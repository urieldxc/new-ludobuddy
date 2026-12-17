-- Spec 009, T3: las tablas nuevas no admiten escritura directa (CA6). Supabase concede por defecto
-- todos los permisos a authenticated y anon sobre las tablas nuevas: se retiran aquí.
revoke all on public.alumno_formas from anon, authenticated;
revoke all on public.alumno_rangos from anon, authenticated;
revoke all on public.propuestas_ascenso from anon, authenticated;
grant select on public.alumno_formas to authenticated;
grant select on public.alumno_rangos to authenticated;
