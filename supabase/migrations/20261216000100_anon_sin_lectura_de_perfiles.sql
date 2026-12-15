-- El visitante anónimo solo necesita leer las academias (lista del registro).
-- Se retiran del resto los privilegios que Supabase concede por defecto.
revoke all on public.perfiles, public.tutores from anon;
