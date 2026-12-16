-- Complemento de la T11 (spec 001): CA1, CA2, CA4, CA6 y CA7 que no cubría seguridad_001.
-- Se ejecutan dentro de una transacción que termina en ROLLBACK: no dejan datos.
--   npx supabase db query --remote -f supabase/tests/seguridad_001b.sql
begin;

insert into public.academias (id, nombre) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Test A'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Test B');

-- Usuarios (el trigger crea sus perfiles en estado pendiente).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'rector@t.es', '{"rol":"alumno","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Rector","telefono":"1","nacimiento":"1980-01-01"}'),
  ('00000000-0000-0000-0000-0000000000a1', 'deana@t.es', '{"rol":"dean","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Dean A","telefono":"1","nacimiento":"1980-01-01"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'deanb@t.es', '{"rol":"dean","academia_id":"bbbbbbbb-0000-0000-0000-00000000000b","nombre":"Dean B","telefono":"1","nacimiento":"1980-01-01"}'),
  ('00000000-0000-0000-0000-0000000000a2', 'profa@t.es', '{"rol":"profesor","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Prof A","telefono":"1","nacimiento":"1985-01-01"}'),
  ('00000000-0000-0000-0000-0000000000a3', 'alua@t.es', '{"rol":"alumno","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Alumno A","telefono":"1","nacimiento":"2000-01-01"}'),
  ('00000000-0000-0000-0000-0000000000a4', 'menor@t.es', '{"rol":"alumno","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Menor A","telefono":"1","nacimiento":"2015-01-01","tutor_nombre":"Tutor","tutor_contacto":"600","tutor_consentimiento":true}'),
  ('00000000-0000-0000-0000-0000000000b3', 'alub@t.es', '{"rol":"alumno","academia_id":"bbbbbbbb-0000-0000-0000-00000000000b","nombre":"Alumno B","telefono":"1","nacimiento":"2000-01-01"}');

-- Promoción a Rector como lo hace el script de instalación (T7).
update public.perfiles set rol = 'rector', academia_id = null, estado = 'activo'
 where id = '00000000-0000-0000-0000-000000000001';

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
  a constant text := 'aaaaaaaa-0000-0000-0000-00000000000a';
  n int;
  antes int;
  cols text;
begin
  -- CA1: el registro exige los datos y la cuenta nace pendiente.
  perform public.t_falla(format($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'f1@t.es', '{"rol":"alumno","academia_id":"%s","telefono":"1","nacimiento":"2000-01-01"}')$$, a), 'registro sin nombre');
  perform public.t_falla(format($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'f3@t.es', '{"rol":"alumno","academia_id":"%s","nombre":"x","telefono":"1"}')$$, a), 'registro sin fecha de nacimiento');
  perform public.t_falla($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'f4@t.es', '{"rol":"alumno","academia_id":"00000000-0000-0000-0000-000000000999","nombre":"x","telefono":"1","nacimiento":"2000-01-01"}')$$, 'registro en academia inexistente');
  insert into auth.users (id, email, raw_user_meta_data) values
    ('00000000-0000-0000-0000-0000000000c1', 'ok@t.es', format('{"rol":"alumno","academia_id":"%s","nombre":"Ok","telefono":"1","nacimiento":"2000-01-01"}', a)::jsonb);
  if (select estado from public.perfiles where id = '00000000-0000-0000-0000-0000000000c1') <> 'pendiente' then
    raise exception 'la cuenta nueva no está pendiente'; end if;

  -- CA4: menor sin nombre, sin contacto o sin consentimiento del tutor no se registra.
  perform public.t_falla(format($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'm1@t.es', '{"rol":"alumno","academia_id":"%s","nombre":"m","telefono":"1","nacimiento":"2015-01-01","tutor_contacto":"600","tutor_consentimiento":true}')$$, a), 'menor sin nombre de tutor');
  perform public.t_falla(format($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'm2@t.es', '{"rol":"alumno","academia_id":"%s","nombre":"m","telefono":"1","nacimiento":"2015-01-01","tutor_nombre":"T","tutor_consentimiento":true}')$$, a), 'menor sin contacto de tutor');
  perform public.t_falla(format($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'm3@t.es', '{"rol":"alumno","academia_id":"%s","nombre":"m","telefono":"1","nacimiento":"2015-01-01","tutor_nombre":"T","tutor_contacto":"600","tutor_consentimiento":false}')$$, a), 'menor sin consentimiento');
  insert into auth.users (id, email, raw_user_meta_data) values
    ('00000000-0000-0000-0000-0000000000c2', 'm4@t.es', format('{"rol":"alumno","academia_id":"%s","nombre":"m","telefono":"1","nacimiento":"2015-01-01","tutor_nombre":"T","tutor_contacto":"600","tutor_consentimiento":true}', a)::jsonb);
  if not exists (select 1 from public.tutores where alumno_id = '00000000-0000-0000-0000-0000000000c2') then
    raise exception 'el menor con datos completos no tiene tutor'; end if;
  -- Un adulto no necesita tutor.
  if exists (select 1 from public.tutores where alumno_id = '00000000-0000-0000-0000-0000000000c1') then
    raise exception 'un adulto tiene tutor'; end if;

  -- CA2: pendiente y rechazada no tienen rol; al aprobarla, sí.
  perform public.t_como('00000000-0000-0000-0000-000000000001');
  perform public.aprobar_cuenta('00000000-0000-0000-0000-0000000000a1');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  if public.rol_actual() <> 'dean' then raise exception 'el Dean aprobado no tiene rol'; end if;
  perform public.rechazar_cuenta('00000000-0000-0000-0000-0000000000c1', 'No eres de la academia');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000c1');
  if public.rol_actual() is not null then raise exception 'la rechazada tiene rol'; end if;
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.aprobar_cuenta('00000000-0000-0000-0000-0000000000c2');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000c2');
  if public.rol_actual() <> 'alumno' then raise exception 'el alumno aprobado no tiene rol'; end if;
  reset role;

  -- CA6: ninguna función que el profesor usa devuelve datos personales del alumno.
  select string_agg(p.proname || ' -> ' || pg_get_function_result(p.oid), E'\n') into cols
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.proname in ('obtener_lista', 'alumnos_de_sesion');
  if cols is null then raise exception 'no se encontraron las funciones del profesor'; end if;
  -- Excepción de la spec (003 R9): el tutor de un invitado menor lo anota el propio profesor.
  cols := regexp_replace(cols, 'tutor_(consentimiento|contacto)', '', 'g');
  if cols ~* '(correo|telefono|nacimiento|tutor|email)' then
    raise exception 'una función del profesor expone datos personales: %', cols; end if;

  -- CA7: el script del primer Rector no crea un segundo Rector.
  select count(*) into antes from public.perfiles where rol = 'rector';
  update public.perfiles
     set rol = 'rector', academia_id = null, estado = 'activo', motivo_rechazo = null, actualizado_en = now()
   where correo = 'ok@t.es'
     and not exists (select 1 from public.perfiles where rol = 'rector');
  select count(*) into n from public.perfiles where rol = 'rector';
  if n <> antes then raise exception 'el script creó otro Rector (% -> %)', antes, n; end if;
  -- Ni la aprobación ni un Dean pueden crear un Rector.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.t_falla($$update public.perfiles set rol = 'rector' where id = '00000000-0000-0000-0000-0000000000c2'$$, 'un Dean hace rector a alguien');
  reset role;
end $t$;

select 'TODAS LAS PRUEBAS 001b PASAN' as resultado;
rollback;
