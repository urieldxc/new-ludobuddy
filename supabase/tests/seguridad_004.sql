-- Pruebas de las RPC de la spec 002 (spec 004).
-- Dentro de una transacción con ROLLBACK:
--   npx supabase db query --remote --yes -f supabase/tests/seguridad_004.sql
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
  dean_a uuid := '00000000-0000-0000-0000-0000000000a1';
  dean_b uuid := '00000000-0000-0000-0000-0000000000b1';
  prof_a uuid := '00000000-0000-0000-0000-0000000000a2';
  prof_b uuid := '00000000-0000-0000-0000-0000000000b2';
  rector uuid := '00000000-0000-0000-0000-000000000001';
  cA uuid := 'dddddddd-0000-0000-0000-0000000000c1';
  cB uuid := 'dddddddd-0000-0000-0000-0000000000c2';
  p1 uuid := 'cccccccc-0000-0000-0000-000000000001';
  sA1 uuid := 'eeeeeeee-0000-0000-0000-0000000000a1';
  sA2 uuid := 'eeeeeeee-0000-0000-0000-0000000000a2';
  sB1 uuid := 'eeeeeeee-0000-0000-0000-0000000000b1';
  n int;
begin
  insert into public.clases (id, academia_id, nombre, dia, hora, profesor_id) values
    (cA, 'aaaaaaaa-0000-0000-0000-00000000000a', 'Clase A', 1, '18:00', prof_a),
    (cB, 'bbbbbbbb-0000-0000-0000-00000000000b', 'Clase B', 1, '18:00', prof_b);
  insert into public.matriculas (alumno_id, clase_id, desde) values (a3, cA, current_date - 200), (a4, cA, current_date - 200);
  insert into public.sesiones (id, clase_id, fecha, hora, inicio)
  select id, c, (i at time zone 'Europe/Madrid')::date, (i at time zone 'Europe/Madrid')::time, i from (values
    (sA1, cA, now() - interval '1 hour'),
    (sA2, cA, now() - interval '2 hours'),
    (sB1, cB, now() - interval '90 minutes')
  ) v(id, c, i);
  -- a3: aviso en sA1, sin aviso en sA2 (con concesión) y recuperación en B.
  insert into public.avisos (alumno_id, sesion_id) values (a3, sA1);
  insert into public.inscripciones_recuperacion (alumno_id, sesion_id) values (a3, sB1);
  perform public.t_como(prof_a);
  perform public.guardar_lista(sA1, format('[{"alumno_id":"%s","estado":"ausente"},{"alumno_id":"%s","estado":"presente"}]', a3, a4)::jsonb);
  perform public.guardar_lista(sA2, format('[{"alumno_id":"%s","estado":"ausente"}]', a3)::jsonb);
  reset role;
  perform public.t_como(prof_b);
  perform public.guardar_lista(sB1, format('[{"alumno_id":"%s","estado":"presente"}]', a3)::jsonb);
  reset role;
  perform public.t_como(dean_a);
  perform public.conceder_recuperable(sA2, a3, 'x');
  reset role;

  -- CA1: el alumno ve lo suyo, con aviso, concesión y la recuperación hecha en otra academia.
  perform public.t_como(a3);
  select count(*) into n from public.seguimiento_alumno(a3, p1);
  if n <> 3 then raise exception 'seguimiento del alumno: esperadas 3 filas, hay %', n; end if;
  if (select con_aviso from public.seguimiento_alumno(a3, p1) where sesion_id = sA1) is not true then raise exception 'falta el aviso'; end if;
  if (select concedido || '/' || concedido_por from public.seguimiento_alumno(a3, p1) where sesion_id = sA2) <> '1/Dean A' then raise exception 'falta la concesión y quién la dio'; end if;
  if (select tipo from public.seguimiento_alumno(a3, p1) where sesion_id = sB1) <> 'recuperacion' then raise exception 'falta la recuperación'; end if;
  perform public.t_falla(format($$select * from public.seguimiento_alumno(%L, %L)$$, a4, p1), 'alumno ve el seguimiento de otro (CA1)');
  perform public.t_falla(format($$select * from public.seguimiento_alumno(%L, 'cccccccc-0000-0000-0000-0000000000ff')$$, a3), 'periodo inexistente');
  reset role;

  -- CA3: el Dean ve a los suyos; el de otra academia no.
  perform public.t_como(dean_a);
  if (select count(*) from public.seguimiento_alumno(a3, p1)) <> 3 then raise exception 'el Dean A no ve a su alumno'; end if;
  reset role;
  perform public.t_como(dean_b);
  perform public.t_falla(format($$select * from public.seguimiento_alumno(%L, %L)$$, a3, p1), 'Dean B ve a un alumno de A (CA3)');
  reset role;
  perform public.t_como(rector);
  if (select count(*) from public.seguimiento_alumno(a3, p1)) <> 3 then raise exception 'el Rector no ve el seguimiento'; end if;
  reset role;

  -- CA2: el profesor nunca recibe seguimiento, porcentajes, saldo ni dashboard.
  perform public.t_como(prof_a);
  perform public.t_falla(format($$select * from public.seguimiento_alumno(%L, %L)$$, a3, p1), 'profesor ve el seguimiento (CA2)');
  perform public.t_falla(format($$select * from public.dashboard_asistencias(%L)$$, p1), 'profesor ve el dashboard (CA2)');
  perform public.t_falla(format($$select public.saldo_alumno(%L)$$, a3), 'profesor ve el saldo (CA2)');
  if (select count(*) from public.asistencias) <> 0 or (select count(*) from public.movimientos_saldo) <> 0 then
    raise exception 'el profesor lee asistencias o saldo directamente (CA2)';
  end if;
  reset role;

  set local role anon;
  perform public.t_falla(format($$select * from public.seguimiento_alumno(%L, %L)$$, a3, p1), 'anon ve el seguimiento');
  reset role;
end $t$;

select 'TODAS LAS PRUEBAS DE LA SPEC 004 PASAN' as resultado;
rollback;
