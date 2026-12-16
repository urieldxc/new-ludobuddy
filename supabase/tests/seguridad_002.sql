-- Pruebas de seguridad de la spec 002 (lectura por rol, sin escrituras directas; CA4).
-- Se ejecutan dentro de una transacción que termina en ROLLBACK: no dejan datos.
--   npx supabase db query --remote --yes -f supabase/tests/seguridad_002.sql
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
  ('00000000-0000-0000-0000-0000000000a4', 'alua2@t.es', '{"rol":"alumno","academia_id":"aaaaaaaa-0000-0000-0000-00000000000a","nombre":"Alumno A2","telefono":"1","nacimiento":"2000-01-01"}'),
  ('00000000-0000-0000-0000-0000000000b3', 'alub@t.es', '{"rol":"alumno","academia_id":"bbbbbbbb-0000-0000-0000-00000000000b","nombre":"Alumno B","telefono":"1","nacimiento":"2000-01-01"}');

update public.perfiles set rol = 'rector', academia_id = null where id = '00000000-0000-0000-0000-000000000001';
update public.perfiles set estado = 'activo' where correo like '%@t.es';

insert into public.periodos (id, nombre, inicio, fin)
  values ('cccccccc-0000-0000-0000-000000000001', '2026-2027', '2026-09-01', '2027-08-31');

insert into public.clases (id, academia_id, nombre, dia, hora, profesor_id) values
  ('dddddddd-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Lunes A', 1, '18:00', '00000000-0000-0000-0000-0000000000a2'),
  ('dddddddd-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-00000000000b', 'Lunes B', 1, '18:00', '00000000-0000-0000-0000-0000000000b2');

insert into public.matriculas (alumno_id, clase_id, desde) values
  ('00000000-0000-0000-0000-0000000000a3', 'dddddddd-0000-0000-0000-00000000000a', '2026-09-07'),
  ('00000000-0000-0000-0000-0000000000a4', 'dddddddd-0000-0000-0000-00000000000a', '2026-09-07'),
  ('00000000-0000-0000-0000-0000000000b3', 'dddddddd-0000-0000-0000-00000000000b', '2026-09-07');

insert into public.sesiones (clase_id, fecha, hora, inicio) values
  ('dddddddd-0000-0000-0000-00000000000a', '2026-09-07', '18:00', '2026-09-07 16:00+00'),
  ('dddddddd-0000-0000-0000-00000000000b', '2026-09-07', '18:00', '2026-09-07 16:00+00');
insert into public.festivos (academia_id, fecha) values ('aaaaaaaa-0000-0000-0000-00000000000a', '2026-12-08');
insert into public.alumno_periodo (alumno_id, periodo_id, federado) values
  ('00000000-0000-0000-0000-0000000000a3', 'cccccccc-0000-0000-0000-000000000001', true),
  ('00000000-0000-0000-0000-0000000000b3', 'cccccccc-0000-0000-0000-000000000001', true);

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

create function public.t_cuenta(p_sql text) returns int language plpgsql as $f$
declare n int;
begin
  execute 'select count(*) from (' || p_sql || ') q' into n;
  return n;
end $f$;

do $t$
declare n int;
begin
  -- Constraints de datos.
  perform public.t_falla($$insert into public.periodos (nombre, inicio, fin) values ('solape', '2027-01-01', '2027-12-31')$$, 'periodos solapados');
  perform public.t_falla($$insert into public.clases (academia_id, nombre, dia, hora) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Mal', 8, '10:00')$$, 'día de semana 8');
  perform public.t_falla($$insert into public.matriculas (alumno_id, clase_id, desde) values ('00000000-0000-0000-0000-0000000000a3', 'dddddddd-0000-0000-0000-00000000000a', '2026-10-01')$$, 'matrícula abierta duplicada');

  -- Rector: ve todo.
  perform public.t_como('00000000-0000-0000-0000-000000000001');
  if public.t_cuenta('select 1 from public.clases') <> 2 then raise exception 'rector no ve 2 clases'; end if;
  if public.t_cuenta('select 1 from public.matriculas') <> 3 then raise exception 'rector no ve 3 matrículas'; end if;
  reset role;

  -- Dean A: solo su academia (CA4), sin escrituras directas.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  if public.t_cuenta('select 1 from public.clases') <> 1 then raise exception 'dean A no ve solo 1 clase'; end if;
  if public.t_cuenta('select 1 from public.matriculas') <> 2 then raise exception 'dean A no ve 2 matrículas'; end if;
  if public.t_cuenta('select 1 from public.sesiones') <> 1 then raise exception 'dean A no ve solo 1 sesión'; end if;
  if public.t_cuenta('select 1 from public.alumno_periodo') <> 1 then raise exception 'dean A no ve solo 1 alumno_periodo'; end if;
  if public.t_cuenta('select 1 from public.festivos') <> 1 then raise exception 'dean A no ve su festivo'; end if;
  perform public.t_falla($$update public.clases set nombre = 'hack' where id = 'dddddddd-0000-0000-0000-00000000000b'$$, 'dean A edita clase de B');
  perform public.t_falla($$insert into public.clases (academia_id, nombre, dia, hora) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Directa', 2, '10:00')$$, 'dean escribe clase directamente');
  perform public.t_falla($$delete from public.sesiones$$, 'dean borra sesiones');
  reset role;

  -- Dean B no ve la academia A.
  perform public.t_como('00000000-0000-0000-0000-0000000000b1');
  if public.t_cuenta($$select 1 from public.clases where academia_id = 'aaaaaaaa-0000-0000-0000-00000000000a'$$) <> 0 then raise exception 'dean B ve clases de A'; end if;
  if public.t_cuenta($$select 1 from public.festivos where academia_id = 'aaaaaaaa-0000-0000-0000-00000000000a'$$) <> 0 then raise exception 'dean B ve festivos de A'; end if;
  reset role;

  -- Profesor A: solo sus clases y sesiones; nada de matrículas ni alumno_periodo.
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  if public.t_cuenta('select 1 from public.clases') <> 1 then raise exception 'profesor no ve solo su clase'; end if;
  if public.t_cuenta('select 1 from public.sesiones') <> 1 then raise exception 'profesor no ve solo su sesión'; end if;
  if public.t_cuenta('select 1 from public.matriculas') <> 0 then raise exception 'profesor ve matrículas'; end if;
  if public.t_cuenta('select 1 from public.alumno_periodo') <> 0 then raise exception 'profesor ve alumno_periodo'; end if;
  reset role;

  -- Alumno A: clases de su academia, solo sus matrículas y su alumno_periodo.
  perform public.t_como('00000000-0000-0000-0000-0000000000a3');
  if public.t_cuenta('select 1 from public.clases') <> 1 then raise exception 'alumno no ve las clases de su academia'; end if;
  if public.t_cuenta('select 1 from public.matriculas') <> 1 then raise exception 'alumno no ve solo su matrícula'; end if;
  if public.t_cuenta('select 1 from public.alumno_periodo') <> 1 then raise exception 'alumno no ve solo su alumno_periodo'; end if;
  perform public.t_falla($$update public.alumno_periodo set federado = false$$, 'alumno edita su federado');
  reset role;

  -- Anónimo: nada.
  set local role anon;
  perform public.t_falla($$select count(*) from public.clases$$, 'anon lee clases');
  perform public.t_falla($$select count(*) from public.periodos$$, 'anon lee periodos');
  reset role;
end $t$;

select 'TODAS LAS PRUEBAS DE SEGURIDAD 002 PASAN' as resultado;
rollback;
