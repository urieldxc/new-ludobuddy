-- Pruebas de las RPC de la spec 002 (T4 academias, T5 clases y sesiones).
-- Dentro de una transacción con ROLLBACK:
--   npx supabase db query --remote --yes -f supabase/tests/rpc_002.sql
begin;

-- Los datos reales no entran en las pruebas: se vacían dentro de la transacción (que acaba en rollback).
delete from public.movimientos_saldo; delete from public.inscripciones_recuperacion;
delete from public.asistencia_invitados; delete from public.invitados; delete from public.asistencias; delete from public.avisos;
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
  ('00000000-0000-0000-0000-0000000000a3', 'alua@t.es', '{"rol":"alumno","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Alumno A","telefono":"1","nacimiento":"2000-01-01"}');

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
  v_academia uuid;
  v_clase uuid;
  v_clase2 uuid;
  n int;
  hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  -- T4: academias.
  perform public.t_como('00000000-0000-0000-0000-000000000001');
  v_academia := public.crear_academia('Nueva', 'Alicante');
  if (select ciudad from public.academias where id = v_academia) <> 'Alicante' then raise exception 'sin ciudad'; end if;
  perform public.t_falla($$select public.crear_academia('Sin ciudad', ' ')$$, 'academia sin ciudad');
  perform public.editar_academia(v_academia, 'Nueva 2', 'Elche');
  if (select nombre || ciudad from public.academias where id = v_academia) <> 'Nueva 2Elche' then raise exception 'no editó'; end if;
  perform public.activar_academia(v_academia, false);
  reset role;
  if (select count(*) from public.academias where id = v_academia and not activa) <> 1 then raise exception 'no desactivó'; end if;

  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.t_falla($$select public.crear_academia('Hack', 'X')$$, 'dean crea academia');
  perform public.t_falla($$select public.editar_academia('aaaaaaaa-0000-0000-0000-00000000000a', 'Hack', 'X')$$, 'dean edita academia');
  perform public.t_falla($$select public.activar_academia('aaaaaaaa-0000-0000-0000-00000000000a', false)$$, 'dean desactiva academia');
  reset role;

  -- Anónimo: solo academias activas. Registro en academia desactivada falla.
  set local role anon;
  select count(*) into n from public.academias where id = v_academia;
  if n <> 0 then raise exception 'anon ve academia desactivada'; end if;
  reset role;
  perform public.t_falla(format($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'x@t.es', '{"rol":"alumno","academia_id":"%s","nombre":"x","telefono":"1","nacimiento":"1990-01-01"}')$$, v_academia), 'registro en academia desactivada');

  -- T5: festivo antes de crear la clase; la sesión de ese día nace cancelada.
  insert into public.festivos (academia_id, fecha) values ('aaaaaaaa-0000-0000-0000-00000000000a', '2026-12-07');

  -- Generación equivalente al dominio (src/domain/sesiones.ts): lunes 18:00 desde el 1-sep-2026.
  insert into public.clases (id, academia_id, nombre, dia, hora, profesor_id)
    values ('dddddddd-0000-0000-0000-0000000000f1', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Eq lunes', 1, '18:00', '00000000-0000-0000-0000-0000000000a2');
  perform public.generar_sesiones_clase('dddddddd-0000-0000-0000-0000000000f1', '2026-09-01');
  select count(*) into n from public.sesiones where clase_id = 'dddddddd-0000-0000-0000-0000000000f1';
  if n <> 47 then raise exception 'lunes: esperadas 47 sesiones, hay %', n; end if;
  if exists (select 1 from public.sesiones where clase_id = 'dddddddd-0000-0000-0000-0000000000f1' and extract(month from fecha) = 8) then raise exception 'hay sesiones en agosto'; end if;
  if (select estado from public.sesiones where clase_id = 'dddddddd-0000-0000-0000-0000000000f1' and fecha = '2026-12-07') <> 'cancelada' then raise exception 'festivo no cancelado'; end if;
  if (select count(*) from public.sesiones where clase_id = 'dddddddd-0000-0000-0000-0000000000f1' and estado = 'cancelada') <> 1 then raise exception 'más de una cancelada'; end if;
  -- Sin duplicar al repetir.
  perform public.generar_sesiones_clase('dddddddd-0000-0000-0000-0000000000f1', '2026-09-01');
  select count(*) into n from public.sesiones where clase_id = 'dddddddd-0000-0000-0000-0000000000f1';
  if n <> 47 then raise exception 'duplicó sesiones: %', n; end if;
  -- Hora de Madrid con cambio de horario: domingo 10:00.
  insert into public.clases (id, academia_id, nombre, dia, hora, profesor_id)
    values ('dddddddd-0000-0000-0000-0000000000f2', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Eq domingo', 7, '10:00', '00000000-0000-0000-0000-0000000000a2');
  perform public.generar_sesiones_clase('dddddddd-0000-0000-0000-0000000000f2', '2026-09-01');
  if (select inicio from public.sesiones where clase_id = 'dddddddd-0000-0000-0000-0000000000f2' and fecha = '2026-10-18') <> '2026-10-18 08:00+00' then raise exception 'hora verano'; end if;
  if (select inicio from public.sesiones where clase_id = 'dddddddd-0000-0000-0000-0000000000f2' and fecha = '2026-10-25') <> '2026-10-25 09:00+00' then raise exception 'hora invierno'; end if;

  -- guardar_clase como Dean A.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  v_clase := public.guardar_clase(null, null, 'Martes A', 2, '19:00', '00000000-0000-0000-0000-0000000000a2', 'F4L');
  select count(*) into n from public.sesiones where clase_id = v_clase;
  if n = 0 then raise exception 'guardar_clase no generó sesiones'; end if;
  if exists (select 1 from public.sesiones where clase_id = v_clase and (fecha < hoy or extract(isodow from fecha) <> 2)) then raise exception 'sesiones fuera de rango o de día'; end if;
  perform public.t_falla($$select public.guardar_clase(null, null, 'Prof ajeno', 3, '19:00', '00000000-0000-0000-0000-0000000000b2', 'F4L')$$, 'profesor de otra academia');
  perform public.t_falla($$select public.guardar_clase(null, null, 'Alumno profe', 3, '19:00', '00000000-0000-0000-0000-0000000000a3', 'F4L')$$, 'alumno como profesor');
  perform public.t_falla($$select public.guardar_clase(null, null, 'Sin profe', 3, '19:00', null, 'F4L')$$, 'clase sin profesor');
  perform public.t_falla($$select public.guardar_clase(null, null, '  ', 3, '19:00', '00000000-0000-0000-0000-0000000000a2', 'F4L')$$, 'sin nombre');
  perform public.t_falla($$select public.guardar_clase(null, null, 'Sin forma', 3, '19:00', '00000000-0000-0000-0000-0000000000a2', null)$$, 'clase sin forma');
  perform public.t_falla($$select public.guardar_clase(null, null, 'Día 9', 9, '19:00', '00000000-0000-0000-0000-0000000000a2', 'F4L')$$, 'día 9');
  perform public.t_falla($$select public.guardar_clase(null, null, 'martes a', 3, '19:00', '00000000-0000-0000-0000-0000000000a2', 'F4L')$$, 'nombre duplicado');
  -- Dean A no puede crear en B pasando la academia de B (se ignora) ni editar clases de B.
  perform public.t_falla($$select public.guardar_clase('dddddddd-0000-0000-0000-0000000000b1', null, 'X', 3, '19:00', '00000000-0000-0000-0000-0000000000a2', 'F4L')$$, 'editar clase inexistente');
  -- Cambiar el horario regenera las futuras (ahora miércoles).
  perform public.guardar_clase(v_clase, null, 'Martes A', 3, '19:00', '00000000-0000-0000-0000-0000000000a2', 'F4L');
  if exists (select 1 from public.sesiones where clase_id = v_clase and fecha > hoy and extract(isodow from fecha) <> 3) then raise exception 'quedaron sesiones del día antiguo'; end if;
  if not exists (select 1 from public.sesiones where clase_id = v_clase and fecha > hoy and extract(isodow from fecha) = 3) then raise exception 'no regeneró'; end if;
  reset role;

  -- Dean B no puede editar la clase de A.
  perform public.t_como('00000000-0000-0000-0000-0000000000b1');
  perform public.t_falla(format($$select public.guardar_clase(%L, null, 'Hack', 3, '19:00', '00000000-0000-0000-0000-0000000000b2', 'F4L')$$, v_clase), 'dean B edita clase de A');
  reset role;

  -- Rector crea una clase en la academia B indicando la academia.
  perform public.t_como('00000000-0000-0000-0000-000000000001');
  v_clase2 := public.guardar_clase(null, 'bbbbbbbb-0000-0000-0000-00000000000b', 'Viernes B', 5, '20:00', '00000000-0000-0000-0000-0000000000b2', 'F4L');
  if (select academia_id from public.clases where id = v_clase2) <> 'bbbbbbbb-0000-0000-0000-00000000000b' then raise exception 'rector: academia incorrecta'; end if;
  reset role;

  -- Profesor y alumno no gestionan clases.
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  perform public.t_falla($$select public.guardar_clase(null, null, 'Hack', 3, '19:00', '00000000-0000-0000-0000-0000000000a2', 'F4L')$$, 'profesor guarda clase');
  perform public.t_falla($$select public.generar_sesiones_clase('dddddddd-0000-0000-0000-0000000000f1', '2026-09-01')$$, 'profesor genera sesiones');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a3');
  perform public.t_falla($$select public.guardar_clase(null, null, 'Hack', 3, '19:00', '00000000-0000-0000-0000-0000000000a2', 'F4L')$$, 'alumno guarda clase');
  reset role;
end $t$;

select 'TODAS LAS PRUEBAS DE LAS RPC 002 PASAN' as resultado;
rollback;
