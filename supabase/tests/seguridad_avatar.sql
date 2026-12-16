-- Pruebas de las RPC de la spec 002 (avatares (spec 001 R7)).
-- Dentro de una transacción con ROLLBACK:
--   npx supabase db query --remote --yes -f supabase/tests/seguridad_avatar.sql
begin;

-- Los datos reales no entran en las pruebas: se vacían dentro de la transacción (que acaba en rollback).
delete from public.asistencia_invitados; delete from public.invitados; delete from public.asistencias; delete from public.avisos;
delete from public.movimientos_saldo; delete from public.inscripciones_recuperacion;
delete from public.alumno_periodo; delete from public.matriculas; delete from public.sesiones;
delete from public.festivos; delete from public.clases; delete from public.periodos;

insert into public.academias (id, nombre, ciudad) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Test A', 'Valencia'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Test B', 'Castellón');

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'rector@t.es', '{"rol":"alumno","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Rector","telefono":"1","nacimiento":"1980-01-01"}'),
  ('00000000-0000-0000-0000-0000000000a1', 'deana@t.es', '{"rol":"dean","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Dean A","telefono":"1","nacimiento":"1980-01-01"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'deanb@t.es', '{"rol":"dean","academia_id":"bbbbbbbb-0000-0000-0000-00000000000b","nombre":"Dean B","telefono":"1","nacimiento":"1980-01-01"}'),
  ('00000000-0000-0000-0000-0000000000a2', 'profa@t.es', '{"rol":"profesor","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Prof A","telefono":"1","nacimiento":"1985-01-01"}'),
  ('00000000-0000-0000-0000-0000000000b2', 'profb@t.es', '{"rol":"profesor","academia_id":"bbbbbbbb-0000-0000-0000-00000000000b","nombre":"Prof B","telefono":"1","nacimiento":"1985-01-01"}'),
  ('00000000-0000-0000-0000-0000000000a3', 'alua@t.es', '{"rol":"alumno","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Alumno A","telefono":"1","nacimiento":"2000-01-01"}'),
  ('00000000-0000-0000-0000-0000000000a4', 'alua4@t.es', '{"rol":"alumno","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Alumno A4","telefono":"1","nacimiento":"2000-01-01"}'),
  ('00000000-0000-0000-0000-0000000000b3', 'alub@t.es', '{"rol":"alumno","academia_id":"bbbbbbbb-0000-0000-0000-00000000000b","nombre":"Alumno B","telefono":"1","nacimiento":"2000-01-01"}');

update public.perfiles set rol = 'rector', academia_id = null where id = '00000000-0000-0000-0000-000000000001';
update public.perfiles set estado = 'activo' where correo like '%@t.es';

-- Periodo que cubre hoy y el curso 2026-2027.
insert into public.periodos (id, nombre, inicio, fin)
  values ('cccccccc-0000-0000-0000-000000000001', 'curso', '2026-09-01', '2027-08-31');

create function public.t_como(p_id uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_id::text, true);
  execute 'set local role authenticated';
end $f$;

create function public.t_falla(p_sql text, p_msg text) returns void language plpgsql as $f$
begin
  begin
    execute p_sql;
  exception when others then
    return;
  end;
  raise exception 'DEBIA FALLAR: %', p_msg;
end $f$;

do $t$
declare
  a3 uuid := '00000000-0000-0000-0000-0000000000a3';
  a4 uuid := '00000000-0000-0000-0000-0000000000a4';
  b3 uuid := '00000000-0000-0000-0000-0000000000b3';
  dean_a uuid := '00000000-0000-0000-0000-0000000000a1';
  dean_b uuid := '00000000-0000-0000-0000-0000000000b1';
  prof_a uuid := '00000000-0000-0000-0000-0000000000a2';
  rector uuid := '00000000-0000-0000-0000-000000000001';
  n int;
begin
  -- Cada usuario sube solo a su carpeta (todos los roles).
  perform public.t_como(a3);
  insert into storage.objects (bucket_id, name) values ('avatares', a3 || '/avatar');
  perform public.t_falla(format($$insert into storage.objects (bucket_id, name) values ('avatares', '%s/avatar')$$, a4), 'subir a la carpeta de otro');
  perform public.t_falla($$insert into storage.objects (bucket_id, name) values ('avatares', 'sueltos/avatar')$$, 'subir fuera de una carpeta de usuario');
  reset role;
  perform public.t_como(prof_a);
  insert into storage.objects (bucket_id, name) values ('avatares', prof_a || '/avatar');
  reset role;
  perform public.t_como(b3);
  insert into storage.objects (bucket_id, name) values ('avatares', b3 || '/avatar');
  reset role;
  perform public.t_como(rector);
  insert into storage.objects (bucket_id, name) values ('avatares', rector || '/avatar');
  reset role;

  -- Lectura: dueño, su academia y el Rector.
  perform public.t_como(a3);
  select count(*) into n from storage.objects where bucket_id = 'avatares' and name = a3 || '/avatar';
  if n <> 1 then raise exception 'el dueño no ve su imagen'; end if;
  select count(*) into n from storage.objects where bucket_id = 'avatares' and name = prof_a || '/avatar';
  if n <> 1 then raise exception 'un alumno no ve la imagen del profesor de su academia'; end if;
  select count(*) into n from storage.objects where bucket_id = 'avatares' and name = b3 || '/avatar';
  if n <> 0 then raise exception 'un alumno ve la imagen de otra academia'; end if;
  select count(*) into n from storage.objects where bucket_id = 'avatares' and name = rector || '/avatar';
  if n <> 1 then raise exception 'la imagen del Rector no la ven todos'; end if;
  reset role;
  perform public.t_como(dean_b);
  select count(*) into n from storage.objects where bucket_id = 'avatares' and name = a3 || '/avatar';
  if n <> 0 then raise exception 'el Dean B ve la imagen de un alumno de A'; end if;
  reset role;
  perform public.t_como(dean_a);
  select count(*) into n from storage.objects where bucket_id = 'avatares' and name = a3 || '/avatar';
  if n <> 1 then raise exception 'el Dean A no ve la imagen de su alumno'; end if;
  reset role;
  perform public.t_como(rector);
  select count(*) into n from storage.objects where bucket_id = 'avatares'
    and name in (a3 || '/avatar', prof_a || '/avatar', b3 || '/avatar', rector || '/avatar'); -- puede haber imágenes reales
  if n <> 4 then raise exception 'el Rector debía ver las 4 imágenes, ve %', n; end if;
  reset role;

  -- Cambio y borrado: solo el dueño.
  perform public.t_como(a4);
  update storage.objects set name = name where bucket_id = 'avatares' and name = a3 || '/avatar';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'a4 modificó la imagen de a3'; end if;
  reset role;
  -- El borrado directo en storage.objects lo bloquea Supabase (se usa la API); se comprueba que la política existe y limita a la carpeta propia.
  select count(*) into n from pg_policies where schemaname='storage' and tablename='objects' and policyname='avatares_baja' and qual like '%es_carpeta_de_usuario%';
  if n <> 1 then raise exception 'falta la política de baja acotada a la carpeta propia'; end if;

  -- Cuentas no activas y anónimos: nada.
  update public.perfiles set estado = 'desactivado' where id = a4;
  perform public.t_como(a4);
  select count(*) into n from storage.objects where bucket_id = 'avatares';
  if n <> 0 then raise exception 'una cuenta desactivada ve imágenes'; end if;
  perform public.t_falla(format($$insert into storage.objects (bucket_id, name) values ('avatares', '%s/avatar')$$, a4), 'cuenta desactivada sube');
  reset role;
  set local role anon;
  select count(*) into n from storage.objects where bucket_id = 'avatares';
  if n <> 0 then raise exception 'anon ve imágenes'; end if;
  reset role;
end $t$;

select 'TODAS LAS PRUEBAS DE AVATARES PASAN' as resultado;
rollback;
