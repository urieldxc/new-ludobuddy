-- Defensa en profundidad: perfiles y tutores solo se escriben por RPC o por el trigger de alta.
-- Supabase concede por defecto ALL a authenticated en tablas de public; sin políticas de
-- escritura RLS ya lo impide, pero se revoca también el privilegio.
revoke insert, update, delete, truncate on public.perfiles from anon, authenticated;
revoke insert, update, delete, truncate on public.tutores from anon, authenticated;
revoke delete, truncate on public.academias from anon, authenticated;
revoke insert, update on public.academias from anon;
