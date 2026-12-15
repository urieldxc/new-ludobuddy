-- T7: instalación del primer Rector (CA7). Se ejecuta una sola vez, a mano, fuera de la app.
-- 1) La persona se registra en la app como cualquier rol (queda pendiente).
-- 2) Sustituye el correo y ejecuta:
--      npx supabase db query --remote -f supabase/seed/primer_rector.sql
-- Si ya existe un Rector no hace nada, así que ejecutarlo dos veces no crea otro.
update public.perfiles
   set rol = 'rector', academia_id = null, estado = 'activo', motivo_rechazo = null, actualizado_en = now()
 where correo = 'CAMBIA_ESTE_CORREO@ejemplo.com'
   and not exists (select 1 from public.perfiles where rol = 'rector');
