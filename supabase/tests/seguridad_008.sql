-- Pruebas de seguridad de la spec 008 (cambios de datos con aprobación).
-- Dentro de una transacción con ROLLBACK:
--   npx supabase db query --remote --yes -f supabase/tests/seguridad_008.sql
begin;

insert into public.academias (id, nombre, ciudad) values
  ('aaaaaaaa-0000-0000-0000-00000000008a', 'Test 008 A', 'Valencia'),
  ('bbbbbbbb-0000-0000-0000-00000000008b', 'Test 008 B', 'Castellón');

insert into auth.users (id, email, raw_user_meta_data)
select id::uuid, correo, jsonb_build_object(
  'rol', rol, 'academia_id', academia, 'nombre', nombre, 'telefono', '600000000', 'nacimiento', '1990-01-01')
from (values
  ('00000000-0000-0000-0000-000000000801', 'rector@t008.es', 'alumno', 'aaaaaaaa-0000-0000-0000-00000000008a', 'Rector'),
  ('00000000-0000-0000-0000-0000000008a1', 'deana@t008.es', 'dean', 'aaaaaaaa-0000-0000-0000-00000000008a', 'Dean A'),
  ('00000000-0000-0000-0000-0000000008b1', 'deanb@t008.es', 'dean', 'bbbbbbbb-0000-0000-0000-00000000008b', 'Dean B'),
  ('00000000-0000-0000-0000-0000000008a2', 'profa@t008.es', 'profesor', 'aaaaaaaa-0000-0000-0000-00000000008a', 'Prof A'),
  ('00000000-0000-0000-0000-0000000008a3', 'alua@t008.es', 'alumno', 'aaaaaaaa-0000-0000-0000-00000000008a', 'Alumno A'),
  ('00000000-0000-0000-0000-0000000008b3', 'alub@t008.es', 'alumno', 'bbbbbbbb-0000-0000-0000-00000000008b', 'Alumno B')
) v(id, correo, rol, academia, nombre);

update public.perfiles set rol = 'rector', academia_id = null where id = '00000000-0000-0000-0000-000000000801';
update public.perfiles set estado = 'activo' where correo like '%@t008.es';

-- Una solicitud pendiente del alumno A, del alumno B y del Dean A.
insert into public.solicitudes_cambio (perfil_id, nombre, telefono, nacimiento)
select id, nombre || ' nuevo', telefono, nacimiento from public.perfiles
where correo in ('alua@t008.es', 'alub@t008.es', 'deana@t008.es');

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

-- Cuántas solicitudes de estas pruebas ve cada persona.
create function public.t_ve(p_id uuid, p_esperadas int, p_msg text) returns void language plpgsql as $f$
declare
  n int;
begin
  perform public.t_como(p_id);
  select count(*) into n from public.solicitudes_cambio s where s.nombre like '% nuevo';
  reset role;
  if n <> p_esperadas then
    raise exception '%: ve % y esperaba %', p_msg, n, p_esperadas;
  end if;
end $f$;

do $t$
declare
  a3 uuid := '00000000-0000-0000-0000-0000000008a3';
  dean_a uuid := '00000000-0000-0000-0000-0000000008a1';
  dean_b uuid := '00000000-0000-0000-0000-0000000008b1';
  prof_a uuid := '00000000-0000-0000-0000-0000000008a2';
  rector uuid := '00000000-0000-0000-0000-000000000801';
begin
  -- CA4, CA7: cada uno ve lo que le toca.
  perform public.t_ve(a3, 1, 'CA7 alumno A solo la suya');
  perform public.t_ve(prof_a, 0, 'CA7 el profesor no ve las ajenas');
  perform public.t_ve(dean_a, 2, 'CA4 Dean A: su alumno y la suya propia');
  perform public.t_ve(dean_b, 1, 'CA4 Dean B: su alumno, nunca el Dean A');
  perform public.t_ve(rector, 3, 'el Rector ve todas');

  -- CA5: nadie escribe directamente, ni en la tabla ni en perfiles.
  perform public.t_como(a3);
  perform public.t_falla(
    format('insert into public.solicitudes_cambio (perfil_id, nombre, telefono, nacimiento) values (%L, ''x'', ''1'', ''1990-01-01'')', a3),
    'insertar directamente');
  perform public.t_falla('update public.solicitudes_cambio set estado = ''aprobada''', 'aprobarse a mano');
  perform public.t_falla('delete from public.solicitudes_cambio', 'borrar');
  perform public.t_falla(format('update public.perfiles set nombre = ''x'' where id = %L', a3), 'CA5 perfiles');
  reset role;

  -- CA6: una sola pendiente por persona.
  perform public.t_falla(
    format('insert into public.solicitudes_cambio (perfil_id, nombre, telefono, nacimiento) values (%L, ''x'', ''1'', ''1990-01-01'')', a3),
    'CA6 segunda pendiente');

  raise notice 'OK seguridad_008';
end $t$;

select 'OK seguridad_008' as resultado;

rollback;
