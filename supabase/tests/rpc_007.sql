-- Pruebas de las RPC de la spec 002 (spec 007).
-- Dentro de una transacción con ROLLBACK:
--   npx supabase db query --remote --yes -f supabase/tests/rpc_007.sql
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
  p2 uuid := 'cccccccc-0000-0000-0000-000000000002';
  sA1 uuid := 'eeeeeeee-0000-0000-0000-0000000000a1';
  sA_fut uuid := 'eeeeeeee-0000-0000-0000-0000000000a2';
  sB_pas uuid := 'eeeeeeee-0000-0000-0000-0000000000b1';
  sB_fut uuid := 'eeeeeeee-0000-0000-0000-0000000000b2';
  sB_fut2 uuid := 'eeeeeeee-0000-0000-0000-0000000000b3';
  sB_tarde uuid := 'eeeeeeee-0000-0000-0000-0000000000b4';
  n int;
begin
  insert into public.clases (id, academia_id, nombre, dia, hora, profesor_id) values
    (cA, 'aaaaaaaa-0000-0000-0000-00000000000a', 'Clase A', 1, '18:00', prof_a),
    (cB, 'bbbbbbbb-0000-0000-0000-00000000000b', 'Clase B', 1, '18:00', prof_b);
  insert into public.matriculas (alumno_id, clase_id, desde) values (a3, cA, current_date - 200), (a4, cA, current_date - 200);

  insert into public.sesiones (id, clase_id, fecha, hora, inicio)
  select id, c, (i at time zone 'Europe/Madrid')::date, (i at time zone 'Europe/Madrid')::time, i from (values
    (sA1, cA, now() - interval '1 hour'),
    (sA_fut, cA, now() + interval '5 hours'),
    (sB_pas, cB, now() - interval '90 minutes'),
    (sB_fut, cB, now() + interval '6 hours'),
    (sB_fut2, cB, now() + interval '7 hours'),
    (sB_tarde, cB, now() + interval '1 hour')
  ) v(id, c, i);

  -- CA3: sin saldo no se puede apuntar.
  perform public.t_como(a3);
  perform public.t_falla(format($$select public.apuntarse_recuperacion(%L)$$, sB_fut), 'apuntarse con saldo 0 (CA3)');
  reset role;

  -- CA1: aviso a tiempo + lista del profesor => saldo +1.
  insert into public.avisos (alumno_id, sesion_id) values (a3, sA1);
  perform public.t_como(prof_a);
  perform public.guardar_lista(sA1, format('[{"alumno_id":"%s","estado":"ausente"}]', a3)::jsonb);
  perform public.t_falla(format($$select public.saldo_alumno(%L)$$, a3), 'profesor ve el saldo (CA6)');
  reset role;
  perform public.t_como(a3);
  if public.saldo_alumno(a3) <> 1 then raise exception 'CA1: saldo esperado 1'; end if;
  reset role;
  -- Guardar otra vez lo mismo no duplica movimientos.
  perform public.t_como(dean_a);
  perform public.guardar_lista(sA1, format('[{"alumno_id":"%s","estado":"ausente"}]', a3)::jsonb);
  reset role;
  if (select count(*) from public.movimientos_saldo where alumno_id = a3) <> 1 then raise exception 'movimiento duplicado'; end if;

  -- R2, R6, R9: apuntarse en otra academia.
  perform public.t_como(a3);
  perform public.apuntarse_recuperacion(sB_fut);
  perform public.t_falla(format($$select public.apuntarse_recuperacion(%L)$$, sB_fut), 'apuntarse dos veces');
  perform public.t_falla(format($$select public.apuntarse_recuperacion(%L)$$, sB_fut2), 'saldo 1 menos 1 apuntada (R2)');
  perform public.t_falla(format($$select public.apuntarse_recuperacion(%L)$$, sA_fut), 'apuntarse a su propia clase');
  perform public.t_falla(format($$select public.apuntarse_recuperacion(%L)$$, sB_tarde), 'a menos de 2 horas');
  select count(*) into n from public.sesiones_recuperables() where sesion_id = sB_fut and apuntada;
  if n <> 1 then raise exception 'sesiones_recuperables no lista la sesión de otra academia'; end if;
  select count(*) into n from public.sesiones_recuperables() where sesion_id = sA_fut;
  if n <> 0 then raise exception 'lista una sesión de su propia clase'; end if;
  perform public.desapuntarse_recuperacion(sB_fut);
  perform public.apuntarse_recuperacion(sB_fut2); -- ahora sí: libre el hueco
  reset role;
  perform public.t_como(prof_a);
  perform public.t_falla($$select * from public.sesiones_recuperables()$$, 'profesor ve recuperables');
  perform public.t_falla(format($$select public.apuntarse_recuperacion(%L)$$, sB_fut), 'profesor se apunta');
  if (select count(*) from public.inscripciones_recuperacion) <> 0 or (select count(*) from public.movimientos_saldo) <> 0 then
    raise exception 'el profesor lee saldo o inscripciones (CA6)';
  end if;
  reset role;

  -- CA2: recuperación en la academia B, ya empezada: entra en la lista como recuperación.
  delete from public.inscripciones_recuperacion;
  insert into public.inscripciones_recuperacion (alumno_id, sesion_id) values (a3, sB_pas);
  perform public.t_como(prof_b);
  select count(*) into n from public.obtener_lista(sB_pas) where clase = 'alumno' and id = a3 and tipo = 'recuperacion' and estado = 'presente';
  if n <> 1 then raise exception 'el profesor de B no ve al visitante como recuperación'; end if;
  perform public.guardar_lista(sB_pas, format('[{"alumno_id":"%s","estado":"presente"}]', a3)::jsonb);
  reset role;
  if (select tipo::text from public.asistencias where sesion_id = sB_pas and alumno_id = a3) <> 'recuperacion' then raise exception 'no quedó como recuperación'; end if;
  if public.saldo_de(a3, p1) <> 0 then raise exception 'CA2: saldo esperado 0, hay %', public.saldo_de(a3, p1); end if;

  -- El Dean B no ve la ficha ni el saldo del visitante (R9, CA11).
  perform public.t_como(dean_b);
  if (select count(*) from public.perfiles where id = a3) <> 0 then raise exception 'Dean B lee la ficha del visitante'; end if;
  if (select count(*) from public.movimientos_saldo) <> 0 then raise exception 'Dean B lee movimientos'; end if;
  perform public.t_falla(format($$select public.saldo_alumno(%L)$$, a3), 'Dean B lee el saldo');
  select count(*) into n from public.dashboard_asistencias(p1, 'aaaaaaaa-0000-0000-0000-00000000000a');
  if n <> 0 then raise exception 'Dean B ve asistencias de la academia A'; end if;
  reset role;
  -- El Dean A sí cuenta la recuperación hecha fuera (CA11).
  perform public.t_como(dean_a);
  select count(*) into n from public.dashboard_asistencias(p1) where alumno_id = a3 and tipo = 'recuperacion' and estado = 'presente';
  if n <> 1 then raise exception 'CA11: el dashboard de A no cuenta la recuperación en B'; end if;
  reset role;
  perform public.t_como(rector);
  select count(*) into n from public.dashboard_asistencias(p1, null);
  if n < 2 then raise exception 'Rector no ve todas las academias'; end if;
  reset role;
  perform public.t_como(prof_a);
  perform public.t_falla(format($$select * from public.dashboard_asistencias(%L)$$, p1), 'profesor abre el dashboard (CA6)');
  reset role;
  perform public.t_como(a3);
  perform public.t_falla(format($$select * from public.dashboard_asistencias(%L)$$, p1), 'alumno abre el dashboard');
  reset role;

  -- CA4: falta a la recuperación sin avisar => pierde el recuperable.
  perform public.t_como(dean_b);
  perform public.guardar_lista(sB_pas, format('[{"alumno_id":"%s","estado":"ausente"}]', a3)::jsonb);
  reset role;
  if public.saldo_de(a3, p1) <> 0 then raise exception 'CA4: tras perderlo el saldo es 0 (devuelto +1, perdido -1)'; end if;
  if (select count(*) from public.movimientos_saldo where alumno_id = a3 and tipo = 'perdido') <> 1 then raise exception 'CA4: falta el movimiento perdido'; end if;
  -- Vuelve a presente: se devuelve y se gasta de nuevo.
  perform public.t_como(dean_b);
  perform public.guardar_lista(sB_pas, format('[{"alumno_id":"%s","estado":"presente"}]', a3)::jsonb);
  reset role;
  if public.saldo_de(a3, p1) <> 0 then raise exception 'saldo tras volver a presente'; end if;

  -- R8: corregir la falta con aviso original a presente deja el saldo en negativo.
  perform public.t_como(dean_a);
  perform public.guardar_lista(sA1, format('[{"alumno_id":"%s","estado":"presente"}]', a3)::jsonb);
  reset role;
  if public.saldo_de(a3, p1) <> -1 then raise exception 'R8: saldo esperado -1, hay %', public.saldo_de(a3, p1); end if;

  -- R7, CA9: ajuste manual con motivo obligatorio.
  perform public.t_como(dean_a);
  perform public.t_falla(format($$select public.ajustar_saldo(%L, %L, 2, '')$$, a3, p1), 'ajuste sin motivo (CA9)');
  perform public.t_falla(format($$select public.ajustar_saldo(%L, %L, 0, 'x')$$, a3, p1), 'ajuste de 0');
  perform public.ajustar_saldo(a3, p1, 2, 'Compensa la corrección');
  if public.saldo_alumno(a3, p1) <> 1 then raise exception 'saldo tras ajuste'; end if;
  reset role;
  if (select count(*) from public.movimientos_saldo where alumno_id = a3 and tipo = 'ajuste' and creado_por = dean_a and motivo is not null) <> 1 then
    raise exception 'el ajuste no queda registrado con quién y por qué';
  end if;
  foreach n in array array[0] loop
    perform public.t_como(dean_b);
    perform public.t_falla(format($$select public.ajustar_saldo(%L, %L, 1, 'x')$$, a3, p1), 'Dean B ajusta a un alumno de A');
    reset role;
    perform public.t_como(prof_a);
    perform public.t_falla(format($$select public.ajustar_saldo(%L, %L, 1, 'x')$$, a3, p1), 'profesor ajusta');
    reset role;
    perform public.t_como(a3);
    perform public.t_falla(format($$select public.ajustar_saldo(%L, %L, 1, 'x')$$, a3, p1), 'alumno se ajusta');
    reset role;
  end loop;

  -- HU5: conceder un recuperable a una falta sin aviso, y deshacerlo.
  perform public.t_como(prof_a);
  perform public.guardar_lista(sA1, format('[{"alumno_id":"%s","estado":"presente"},{"alumno_id":"%s","estado":"ausente"}]', a3, a4)::jsonb);
  reset role;
  perform public.t_como(dean_a);
  perform public.t_falla(format($$select public.conceder_recuperable(%L, %L, 'x')$$, sA1, a3), 'conceder a un presente');
  perform public.conceder_recuperable(sA1, a4, 'Causa médica');
  perform public.t_falla(format($$select public.conceder_recuperable(%L, %L, 'x')$$, sA1, a4), 'conceder dos veces');
  if public.saldo_alumno(a4, p1) <> 1 then raise exception 'saldo tras conceder'; end if;
  perform public.deshacer_concesion(sA1, a4);
  if public.saldo_alumno(a4, p1) <> 0 then raise exception 'saldo tras deshacer'; end if;
  perform public.t_falla(format($$select public.deshacer_concesion(%L, %L)$$, sA1, a4), 'deshacer sin concesión');
  reset role;
  perform public.t_como(dean_b);
  perform public.t_falla(format($$select public.conceder_recuperable(%L, %L, 'x')$$, sA1, a4), 'Dean B concede en A');
  reset role;

  -- Auditoría: el Dean A lee la de su academia; el Dean B no.
  perform public.t_como(dean_a);
  select count(*) into n from public.auditoria where tabla = 'saldo';
  if n < 3 then raise exception 'el Dean A no ve la auditoría de saldo (%).', n; end if;
  select count(*) into n from public.auditoria where tabla = 'asistencias';
  if n < 1 then raise exception 'el Dean A no ve la auditoría de listas'; end if;
  reset role;
  perform public.t_como(dean_b);
  select count(*) into n from public.auditoria where tabla = 'saldo' or registro like sA1::text || '%';
  if n <> 0 then raise exception 'el Dean B lee la auditoría de A'; end if;
  reset role;

  -- RLS: cada alumno solo lo suyo.
  perform public.t_como(a4);
  if (select count(*) from public.movimientos_saldo where alumno_id <> a4) <> 0 then raise exception 'a4 lee movimientos ajenos'; end if;
  perform public.t_falla(format($$select public.saldo_alumno(%L)$$, a3), 'alumno lee el saldo de otro');
  reset role;
  set local role anon;
  perform public.t_falla($$select count(*) from public.movimientos_saldo$$, 'anon lee movimientos');
  perform public.t_falla($$select count(*) from public.inscripciones_recuperacion$$, 'anon lee inscripciones');
  reset role;

  -- CA8: el periodo siguiente empieza en 0 y el cerrado conserva el saldo.
  insert into public.periodos (id, nombre, inicio, fin) values (p2, 'siguiente', '2027-09-01', '2028-08-31');
  perform public.t_como(dean_a);
  if public.saldo_alumno(a3, p2) <> 0 then raise exception 'CA8: el periodo nuevo no empieza en 0'; end if;
  if public.saldo_alumno(a3, p1) <> 1 then raise exception 'CA8: el periodo cerrado perdió su saldo'; end if;
  reset role;
end $t$;

select 'TODAS LAS PRUEBAS DE LA SPEC 007 PASAN' as resultado;
rollback;
