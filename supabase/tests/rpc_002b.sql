-- Pruebas de las RPC de la spec 002 (T6 a T12).
-- Dentro de una transacción con ROLLBACK:
--   npx supabase db query --remote --yes -f supabase/tests/rpc_002b.sql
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
  v_clase uuid := 'dddddddd-0000-0000-0000-0000000000c1';
  v_sesion uuid := 'eeeeeeee-0000-0000-0000-0000000000e1';
  v_sesion_b uuid := 'eeeeeeee-0000-0000-0000-0000000000e2';
  n int;
  v_fest uuid;
  v_per uuid;
begin
  insert into public.clases (id, academia_id, nombre, dia, hora, profesor_id)
    values (v_clase, 'aaaaaaaa-0000-0000-0000-00000000000a', 'Lunes', 1, '18:00', '00000000-0000-0000-0000-0000000000a2'),
           ('dddddddd-0000-0000-0000-0000000000c2', 'bbbbbbbb-0000-0000-0000-00000000000b', 'Lunes B', 1, '18:00', '00000000-0000-0000-0000-0000000000b2');
  insert into public.sesiones (id, clase_id, fecha, hora, inicio) values
    (v_sesion, v_clase, '2026-09-14', '18:00', '2026-09-14 16:00+00'),
    (v_sesion_b, 'dddddddd-0000-0000-0000-0000000000c2', '2026-09-14', '18:00', '2026-09-14 16:00+00');

  -- T6: cancelar. Profesor titular cancela pero no reactiva; otros no pueden.
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  perform public.cancelar_sesion(v_sesion);
  if (select estado from public.sesiones where id = v_sesion) <> 'cancelada' then raise exception 'no canceló'; end if;
  perform public.t_falla(format($$select public.cancelar_sesion(%L, false)$$, v_sesion), 'profesor reactiva');
  perform public.t_falla(format($$select public.cancelar_sesion(%L)$$, v_sesion_b), 'profesor cancela sesión ajena');
  perform public.t_falla(format($$select public.crear_sesion_extra(%L, '2026-10-01', '10:00')$$, v_clase), 'profesor crea extra');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.cancelar_sesion(v_sesion, false);
  if (select estado from public.sesiones where id = v_sesion) <> 'activa' then raise exception 'dean no reactivó'; end if;
  perform public.t_falla(format($$select public.cancelar_sesion(%L)$$, v_sesion_b), 'dean A cancela sesión de B');
  perform public.crear_sesion_extra(v_clase, '2026-10-01', '10:00');
  if (select count(*) from public.sesiones where clase_id = v_clase and es_extra) <> 1 then raise exception 'sin extra'; end if;
  perform public.t_falla(format($$select public.crear_sesion_extra(%L, '2026-10-01', '10:00')$$, v_clase), 'extra duplicada');
  perform public.asignar_sustituto(v_sesion, '00000000-0000-0000-0000-0000000000a2');
  perform public.t_falla(format($$select public.asignar_sustituto(%L, '00000000-0000-0000-0000-0000000000b2')$$, v_sesion), 'sustituto de otra academia');
  perform public.t_falla($$delete from public.sesiones$$, 'borrar sesiones (CA3)');
  reset role;

  -- T7: festivos cancelan y reactivan solo las suyas.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  v_fest := public.anadir_festivo(null, '2026-09-14', 'Fiesta');
  if (select estado from public.sesiones where id = v_sesion) <> 'cancelada' then raise exception 'festivo no canceló'; end if;
  if (select estado from public.sesiones where id = v_sesion_b) <> 'activa' then raise exception 'festivo afectó a otra academia'; end if;
  perform public.quitar_festivo(v_fest);
  if (select estado from public.sesiones where id = v_sesion) <> 'activa' then raise exception 'quitar festivo no reactivó'; end if;
  perform public.cancelar_sesion(v_sesion); -- manual
  v_fest := public.anadir_festivo(null, '2026-09-14', null);
  perform public.quitar_festivo(v_fest);
  if (select estado from public.sesiones where id = v_sesion) <> 'cancelada' then raise exception 'reactivó una cancelada a mano'; end if;
  perform public.cancelar_sesion(v_sesion, false);
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000b1');
  perform public.anadir_festivo('aaaaaaaa-0000-0000-0000-00000000000a', '2026-10-12', null); -- se crea en B, ignora p_academia
  if exists (select 1 from public.festivos where academia_id = 'aaaaaaaa-0000-0000-0000-00000000000a' and fecha = '2026-10-12') then raise exception 'dean B creó festivo en A'; end if;
  reset role;

  -- T8: matrículas.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.matricular('00000000-0000-0000-0000-0000000000a3', v_clase, '2026-09-07');
  perform public.t_falla(format($$select public.matricular('00000000-0000-0000-0000-0000000000a3', %L)$$, v_clase), 'matrícula duplicada');
  perform public.t_falla(format($$select public.matricular('00000000-0000-0000-0000-0000000000b3', %L)$$, v_clase), 'alumno de otra academia');
  perform public.t_falla($$select public.matricular('00000000-0000-0000-0000-0000000000a3', 'dddddddd-0000-0000-0000-0000000000c2')$$, 'dean A matricula en clase de B');
  reset role;

  -- T12: lista de alumnos para el profesor (solo nombre) y permisos.
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  select count(*) into n from public.alumnos_de_sesion(v_sesion);
  if n <> 1 then raise exception 'profesor debería ver 1 alumno, ve %', n; end if;
  if (select nombre from public.alumnos_de_sesion(v_sesion)) <> 'Alumno A' then raise exception 'nombre incorrecto'; end if;
  perform public.t_falla(format($$select * from public.alumnos_de_sesion(%L)$$, v_sesion_b), 'profesor ve alumnos de sesión ajena');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a3');
  perform public.t_falla(format($$select * from public.alumnos_de_sesion(%L)$$, v_sesion), 'alumno ve lista');
  reset role;

  -- T10: Ludosport+ y federado con auditoría.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.establecer_alumno_periodo('00000000-0000-0000-0000-0000000000a3', 'cccccccc-0000-0000-0000-000000000001', true, true);
  perform public.t_falla($$select public.establecer_alumno_periodo('00000000-0000-0000-0000-0000000000b3', 'cccccccc-0000-0000-0000-000000000001', true, true)$$, 'dean A edita alumno de B');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a3');
  perform public.t_falla($$select public.establecer_alumno_periodo('00000000-0000-0000-0000-0000000000a3', 'cccccccc-0000-0000-0000-000000000001', true, true)$$, 'alumno edita su Ludosport+');
  reset role;
  if (select count(*) from public.auditoria where tabla = 'alumno_periodo' and registro like '00000000-0000-0000-0000-0000000000a3/%') <> 1 then raise exception 'sin auditoría'; end if;

  -- T9: periodos solo el Rector; el nuevo genera sesiones de clases activas.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.t_falla($$select public.crear_periodo('x', '2028-09-01', '2029-08-31')$$, 'dean crea periodo');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-000000000001');
  v_per := public.crear_periodo('2028-2029', '2028-09-01', '2029-08-31');
  if (select count(*) from public.sesiones where clase_id = v_clase and fecha >= '2028-09-01') < 40 then raise exception 'periodo nuevo sin sesiones'; end if;
  perform public.t_falla($$select public.crear_periodo('solape', '2028-10-01', '2029-01-31')$$, 'periodo solapado');
  perform public.editar_periodo(v_per, '2028-2029 bis', '2028-09-01', '2029-08-31');

  -- T11: cambio de academia (Rector): cierra matrículas y audita; el historial queda.
  perform public.cambiar_academia_alumno('00000000-0000-0000-0000-0000000000a3', 'bbbbbbbb-0000-0000-0000-00000000000b');
  if (select academia_id from public.perfiles where id = '00000000-0000-0000-0000-0000000000a3') <> 'bbbbbbbb-0000-0000-0000-00000000000b' then raise exception 'no cambió'; end if;
  if (select count(*) from public.matriculas where alumno_id = '00000000-0000-0000-0000-0000000000a3' and hasta is null) <> 0 then raise exception 'matrícula abierta tras el cambio'; end if;
  if (select count(*) from public.matriculas where alumno_id = '00000000-0000-0000-0000-0000000000a3') <> 1 then raise exception 'se perdió el historial'; end if;
  perform public.t_falla($$select public.cambiar_academia_alumno('00000000-0000-0000-0000-0000000000a3', 'bbbbbbbb-0000-0000-0000-00000000000b')$$, 'misma academia');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000b1');
  perform public.t_falla($$select public.cambiar_academia_alumno('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-0000-0000-0000-00000000000a')$$, 'dean cambia academia');
  reset role;

  -- T8: baja de alumno conserva el historial y bloquea el acceso.
  insert into public.matriculas (alumno_id, clase_id, desde) values ('00000000-0000-0000-0000-0000000000a4', v_clase, '2026-09-07');
  update public.perfiles set estado = 'activo' where id = '00000000-0000-0000-0000-0000000000a4';
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.baja_alumno('00000000-0000-0000-0000-0000000000a4');
  reset role;
  if (select estado from public.perfiles where id = '00000000-0000-0000-0000-0000000000a4') <> 'desactivado' then raise exception 'sin baja'; end if;
  if (select banned_until from auth.users where id = '00000000-0000-0000-0000-0000000000a4') is null then raise exception 'sin bloqueo'; end if;
  if (select count(*) from public.matriculas where alumno_id = '00000000-0000-0000-0000-0000000000a4' and hasta is null) <> 0 then raise exception 'matrícula abierta tras la baja'; end if;
  if (select count(*) from public.matriculas where alumno_id = '00000000-0000-0000-0000-0000000000a4') <> 1 then raise exception 'se perdió la matrícula'; end if;
end $t$;

select 'TODAS LAS PRUEBAS DE LAS RPC 002 (T6-T12) PASAN' as resultado;
rollback;
