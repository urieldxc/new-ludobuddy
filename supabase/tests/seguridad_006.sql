-- Pruebas de las RPC de la spec 002 (spec 006).
-- Dentro de una transacción con ROLLBACK:
--   npx supabase db query --remote --yes -f supabase/tests/seguridad_006.sql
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
  prof_b uuid := '00000000-0000-0000-0000-0000000000b2';
  rector uuid := '00000000-0000-0000-0000-000000000001';
  cA uuid := 'dddddddd-0000-0000-0000-0000000000c1';
  cB uuid := 'dddddddd-0000-0000-0000-0000000000c2';
  p1 uuid := 'cccccccc-0000-0000-0000-000000000001';
  sA1 uuid := 'eeeeeeee-0000-0000-0000-0000000000a1';
  sA2 uuid := 'eeeeeeee-0000-0000-0000-0000000000a2';
  inv uuid := 'ffffffff-0000-0000-0000-000000000001';
  n int;
  j jsonb;
begin
  insert into public.clases (id, academia_id, nombre, dia, hora, profesor_id) values
    (cA, 'aaaaaaaa-0000-0000-0000-00000000000a', 'Clase A', 1, '18:00', prof_a),
    (cB, 'bbbbbbbb-0000-0000-0000-00000000000b', 'Clase B', 1, '18:00', prof_b);
  insert into public.matriculas (alumno_id, clase_id, desde) values (a3, cA, current_date - 200), (a4, cA, current_date - 200);
  insert into public.sesiones (id, clase_id, fecha, hora, inicio, sustituto_id)
  select id, c, (i at time zone 'Europe/Madrid')::date, (i at time zone 'Europe/Madrid')::time, i, sus from (values
    (sA1, cA, now() - interval '1 hour', null::uuid),
    (sA2, cA, now() - interval '2 hours', prof_b)
  ) v(id, c, i, sus);
  insert into public.alumno_periodo (alumno_id, periodo_id, ludosport_plus, federado) values (a3, p1, true, false);
  insert into public.invitados (id, academia_id, sesion_id, nombre, correo, telefono)
    values (inv, 'aaaaaaaa-0000-0000-0000-00000000000a', sA1, 'Invitada Uno', 'inv@x.es', '655555555');

  perform public.t_como(prof_a);
  perform public.guardar_lista(sA1, format('[{"alumno_id":"%s","estado":"presente"},{"alumno_id":"%s","estado":"ausente"}]', a3, a4)::jsonb,
    format('[{"invitado_id":"%s","asistio":true}]', inv)::jsonb);
  reset role;
  perform public.t_como(prof_b);
  perform public.guardar_lista(sA2, format('[{"alumno_id":"%s","estado":"presente"}]', a3)::jsonb);
  reset role;

  -- CA1, CA3: el titular recibe alumnos e invitados, con solo cinco campos y ningún dato personal.
  perform public.t_como(prof_a);
  select count(*) into n from public.reporte_clase(cA, null, null);
  if n <> 4 then raise exception 'reporte_clase del titular: esperadas 4 filas, hay %', n; end if;
  select count(*) into n from public.reporte_clase(cA, null, null) where tipo = 'invitado' and estado = 'presente';
  if n <> 1 then raise exception 'el invitado no sale marcado'; end if;
  select to_jsonb(r) into j from public.reporte_clase(cA, null, null) r limit 1;
  if (select array_agg(k order by k) from jsonb_object_keys(j) k) <> array['con_aviso','estado','fecha','nombre','tipo'] then
    raise exception 'el reporte del profesor trae columnas de más: %', j;
  end if;
  if j::text ~* '(correo|telefono|nacimiento|tutor|ludosport|federado|@)' then raise exception 'dato personal en el reporte del profesor'; end if;
  -- El rango filtra.
  select count(*) into n from public.reporte_clase(cA, current_date + 10, current_date + 20);
  if n <> 0 then raise exception 'el rango no filtra'; end if;
  perform public.t_falla(format($$select * from public.listado_alumnos(null, %L)$$, p1), 'profesor lista alumnos');
  reset role;

  -- CA2: el profesor ajeno no; el sustituto solo ve la sesión que sustituye.
  perform public.t_como(prof_b);
  select count(*) into n from public.reporte_clase(cA, null, null);
  if n <> 1 then raise exception 'el sustituto ve % filas y debía ver 1 (solo su sesión)', n; end if;
  reset role;

  perform public.t_como(prof_a);
  perform public.t_falla(format($$select * from public.reporte_clase(%L, null, null)$$, cB), 'profesor ajeno exporta la clase de otro (CA2)');
  reset role;

  -- Dean A y Rector ven todo de su ámbito; el Dean B y el alumno, nada.
  perform public.t_como(dean_a);
  if (select count(*) from public.reporte_clase(cA, null, null)) <> 4 then raise exception 'el Dean A no ve su clase'; end if;
  reset role;
  perform public.t_como(rector);
  if (select count(*) from public.reporte_clase(cA, null, null)) <> 4 then raise exception 'el Rector no ve la clase'; end if;
  reset role;
  perform public.t_como(dean_b);
  perform public.t_falla(format($$select * from public.reporte_clase(%L, null, null)$$, cA), 'Dean B exporta la clase de A');
  reset role;
  perform public.t_como(a3);
  perform public.t_falla(format($$select * from public.reporte_clase(%L, null, null)$$, cA), 'alumno exporta una clase');
  perform public.t_falla(format($$select * from public.listado_alumnos(null, %L)$$, p1), 'alumno lista alumnos');
  reset role;
  set local role anon;
  perform public.t_falla(format($$select * from public.reporte_clase(%L, null, null)$$, cA), 'anon exporta');
  perform public.t_falla(format($$select * from public.listado_alumnos(null, %L)$$, p1), 'anon lista alumnos');
  reset role;

  -- CA7, CA8: el Dean solo lista a su academia, con Ludosport+ y federado del periodo.
  perform public.t_como(dean_a);
  select count(*) into n from public.listado_alumnos('bbbbbbbb-0000-0000-0000-00000000000b', p1);
  if n <> 2 then raise exception 'el Dean A (pidiendo B) debía recibir solo sus 2 alumnos, recibió %', n; end if;
  if (select count(*) from public.listado_alumnos(null, p1) where alumno_id = b3) <> 0 then raise exception 'el Dean A ve a un alumno de B'; end if;
  if (select ludosport_plus from public.listado_alumnos(null, p1) where alumno_id = a3) is not true then raise exception 'falta Ludosport+'; end if;
  if (select federado from public.listado_alumnos(null, p1) where alumno_id = a3) is not false then raise exception 'federado incorrecto'; end if;
  if (select ludosport_plus from public.listado_alumnos(null, p1) where alumno_id = a4) is not false then raise exception 'sin ficha debe salir false'; end if;
  perform public.t_falla($$select * from public.listado_alumnos(null, 'cccccccc-0000-0000-0000-0000000000ff')$$, 'periodo inexistente');
  reset role;
  perform public.t_como(dean_b);
  select count(*) into n from public.listado_alumnos(null, p1);
  if n <> 1 or (select count(*) from public.listado_alumnos(null, p1) where alumno_id = b3) <> 1 then raise exception 'el Dean B debía ver solo a su alumno'; end if;
  reset role;
  perform public.t_como(rector);
  if (select count(*) from public.listado_alumnos(null, p1)) < 3 then raise exception 'el Rector no ve todas las academias'; end if;
  if (select count(*) from public.listado_alumnos('bbbbbbbb-0000-0000-0000-00000000000b', p1)) <> 1 then raise exception 'el Rector no filtra por academia'; end if;
  reset role;

  -- CA6: el dashboard del Dean solo incluye a los suyos.
  perform public.t_como(dean_a);
  if (select count(*) from public.dashboard_asistencias(p1) where alumno_id = b3) <> 0 then raise exception 'el dashboard de A trae alumnos de B'; end if;
  reset role;
end $t$;

select 'TODAS LAS PRUEBAS DE LA SPEC 006 PASAN' as resultado;
rollback;
