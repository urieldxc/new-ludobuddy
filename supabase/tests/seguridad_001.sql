-- Pruebas de seguridad de la spec 001 (CA1, CA3, CA4, CA6, CA7, R4, R6).
-- Se ejecutan dentro de una transacción que termina en ROLLBACK: no dejan datos.
--   npx supabase db query --remote -f supabase/tests/seguridad_001.sql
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
declare n int;
begin
  -- CA7: registrarse como Rector falla. CA4: menor sin tutor falla.
  perform public.t_falla($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'x@t.es', '{"rol":"rector","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"x","telefono":"1","nacimiento":"1980-01-01"}')$$, 'registro como rector');
  perform public.t_falla($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'y@t.es', '{"rol":"alumno","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"y","telefono":"1","nacimiento":"2015-01-01"}')$$, 'menor sin tutor');
  perform public.t_falla($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'z@t.es', '{"rol":"dean","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"z","telefono":"1","nacimiento":"1980-01-01"}')$$, 'segundo dean en la misma academia');

  -- Cuenta pendiente: sin permisos ni rol.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  if public.rol_actual() is not null then raise exception 'pendiente tiene rol'; end if;
  reset role;

  -- Rector aprueba a Dean A y Dean B; no puede aprobar a un alumno (jerarquía).
  perform public.t_como('00000000-0000-0000-0000-000000000001');
  perform public.aprobar_cuenta('00000000-0000-0000-0000-0000000000a1');
  perform public.aprobar_cuenta('00000000-0000-0000-0000-0000000000b1');
  perform public.t_falla($$select public.aprobar_cuenta('00000000-0000-0000-0000-0000000000a3')$$, 'rector aprueba alumno');
  select count(*) into n from public.perfiles where correo like '%@t.es';
  if n <> 7 then raise exception 'rector debería ver 7 perfiles, ve %', n; end if;
  reset role;

  -- CA3: Dean A solo ve y gestiona su academia.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  select count(*) into n from public.perfiles where academia_id = 'bbbbbbbb-0000-0000-0000-00000000000b';
  if n <> 0 then raise exception 'Dean A ve la academia B'; end if;
  perform public.t_falla($$select public.aprobar_cuenta('00000000-0000-0000-0000-0000000000b3')$$, 'dean A aprueba alumno de B');
  perform public.t_falla($$select public.aprobar_cuenta('00000000-0000-0000-0000-0000000000b1')$$, 'dean A aprueba a dean B');
  perform public.aprobar_cuenta('00000000-0000-0000-0000-0000000000a2');
  perform public.aprobar_cuenta('00000000-0000-0000-0000-0000000000a3');
  perform public.aprobar_cuenta('00000000-0000-0000-0000-0000000000a4');
  if not exists (select 1 from public.tutores where alumno_id = '00000000-0000-0000-0000-0000000000a4' and verificado_por is not null) then
    raise exception 'el Dean no verificó al tutor'; end if;
  select count(*) into n from public.tutores;
  if n <> 1 then raise exception 'Dean A debería ver 1 tutor, ve %', n; end if;
  perform public.t_falla($$select public.aprobar_cuenta('00000000-0000-0000-0000-0000000000a1')$$, 'dean se aprueba a sí mismo');
  reset role;

  -- CA6: el profesor no lee perfiles ajenos ni tutores.
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  if public.rol_actual() <> 'profesor' then raise exception 'profesor sin rol'; end if;
  select count(*) into n from public.perfiles;
  if n <> 1 then raise exception 'profesor ve % perfiles (solo debe ver el suyo)', n; end if;
  select count(*) into n from public.tutores;
  if n <> 0 then raise exception 'profesor ve tutores'; end if;
  perform public.t_falla($$update public.perfiles set rol = 'rector' where id = auth.uid()$$, 'profesor se hace rector (permission denied)');
  perform public.t_falla($$select public.aprobar_cuenta('00000000-0000-0000-0000-0000000000a3')$$, 'profesor aprueba');
  reset role;

  -- El alumno solo ve lo propio (y su tutor).
  perform public.t_como('00000000-0000-0000-0000-0000000000a4');
  select count(*) into n from public.perfiles;
  if n <> 1 then raise exception 'alumno ve % perfiles', n; end if;
  select count(*) into n from public.tutores;
  if n <> 1 then raise exception 'menor no ve a su tutor'; end if;
  reset role;

  -- R4: desactivar bloquea el inicio de sesión (ban) y reactivar lo restablece.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.desactivar_cuenta('00000000-0000-0000-0000-0000000000a3');
  reset role;
  if (select banned_until from auth.users where id = '00000000-0000-0000-0000-0000000000a3') is null then
    raise exception 'desactivada sin bloqueo'; end if;
  perform public.t_como('00000000-0000-0000-0000-0000000000a3');
  if public.rol_actual() is not null then raise exception 'desactivada conserva rol'; end if;
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.reactivar_cuenta('00000000-0000-0000-0000-0000000000a3');
  reset role;
  if (select banned_until from auth.users where id = '00000000-0000-0000-0000-0000000000a3') is not null then
    raise exception 'reactivada sigue bloqueada'; end if;

  -- R2: rechazo con motivo y nueva solicitud.
  perform public.t_como('00000000-0000-0000-0000-0000000000b1');
  perform public.rechazar_cuenta('00000000-0000-0000-0000-0000000000b3', 'Datos incompletos');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000b3');
  if (select motivo_rechazo from public.perfiles where id = auth.uid()) <> 'Datos incompletos' then
    raise exception 'sin motivo de rechazo'; end if;
  perform public.volver_a_solicitar();
  if (select estado from public.perfiles where id = auth.uid()) <> 'pendiente' then
    raise exception 'no volvió a pendiente'; end if;
  reset role;

  -- Anónimo: solo ve academias, nada más.
  set local role anon;
  select count(*) into n from public.academias;
  if n < 2 then raise exception 'anon no ve academias'; end if;
  perform public.t_falla($$select count(*) from public.perfiles$$, 'anon lee perfiles');
  reset role;
end $t$;

select 'TODAS LAS PRUEBAS DE SEGURIDAD 001 PASAN' as resultado;
rollback;
