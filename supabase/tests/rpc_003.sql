-- Pruebas de las RPC de la spec 002 (spec 003).
-- Dentro de una transacción con ROLLBACK:
--   npx supabase db query --remote --yes -f supabase/tests/rpc_003.sql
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
  c uuid := 'dddddddd-0000-0000-0000-0000000000c1';
  s_pasada uuid := 'eeeeeeee-0000-0000-0000-000000000001';
  s_futura uuid := 'eeeeeeee-0000-0000-0000-000000000002';
  s_justa uuid := 'eeeeeeee-0000-0000-0000-000000000003';
  s_tarde uuid := 'eeeeeeee-0000-0000-0000-000000000004';
  s_cancel uuid := 'eeeeeeee-0000-0000-0000-000000000005';
  s_vieja uuid := 'eeeeeeee-0000-0000-0000-000000000006';
  s_otra uuid := 'eeeeeeee-0000-0000-0000-000000000007';
  inv uuid := 'ffffffff-0000-0000-0000-000000000001';
  n int;
  v_inv2 uuid;
  s_otra_fecha uuid := 'eeeeeeee-0000-0000-0000-000000000008';
begin
  insert into public.clases (id, academia_id, nombre, dia, hora, profesor_id) values
    (c, 'aaaaaaaa-0000-0000-0000-00000000000a', 'Clase', 1, '18:00', '00000000-0000-0000-0000-0000000000a2'),
    ('dddddddd-0000-0000-0000-0000000000c2', 'bbbbbbbb-0000-0000-0000-00000000000b', 'Clase B', 1, '18:00', '00000000-0000-0000-0000-0000000000b2');
  insert into public.matriculas (alumno_id, clase_id, desde) values
    ('00000000-0000-0000-0000-0000000000a3', c, current_date - 200),
    ('00000000-0000-0000-0000-0000000000a4', c, current_date - 200);
  update public.perfiles set estado = 'activo' where id = '00000000-0000-0000-0000-0000000000a4';

  -- Sesiones relativas al reloj de la transacción (now() no cambia dentro de ella).
  insert into public.sesiones (id, clase_id, fecha, hora, inicio, estado)
  select id, c, (i at time zone 'Europe/Madrid')::date, (i at time zone 'Europe/Madrid')::time, i, est from (values
    (s_pasada, now() - interval '1 hour', 'activa'::public.estado_sesion),
    (s_futura, now() + interval '5 hours', 'activa'),
    (s_justa, now() + interval '2 hours', 'activa'),
    (s_tarde, now() + interval '2 hours' - interval '1 second', 'activa'),
    (s_cancel, now() - interval '2 hours', 'cancelada'),
    (s_vieja, now() - interval '30 hours', 'activa')
  ) v(id, i, est);
  insert into public.sesiones (id, clase_id, fecha, hora, inicio) values (s_otra_fecha, c, current_date - 3, '10:00', now() - interval '3 days');
  insert into public.sesiones (id, clase_id, fecha, hora, inicio)
    values (s_otra, 'dddddddd-0000-0000-0000-0000000000c2', current_date, '08:00', now() - interval '1 hour');

  -- T5: avisos del alumno.
  perform public.t_como('00000000-0000-0000-0000-0000000000a3');
  perform public.avisar_ausencia(s_futura);
  perform public.avisar_ausencia(s_justa); -- a 2 h justas, permitido (CA1)
  perform public.t_falla(format($$select public.avisar_ausencia(%L)$$, s_tarde), 'avisar a menos de 2 h (CA2)');
  perform public.t_falla(format($$select public.avisar_ausencia(%L)$$, s_pasada), 'avisar sesión empezada');
  perform public.t_falla(format($$select public.avisar_ausencia(%L)$$, s_cancel), 'avisar sesión cancelada');
  perform public.t_falla(format($$select public.avisar_ausencia(%L)$$, s_otra), 'avisar sesión de otra clase');
  perform public.avisar_ausencia(s_futura); -- repetir no falla ni duplica
  if (select count(*) from public.avisos where sesion_id = s_futura) <> 1 then raise exception 'aviso duplicado'; end if;
  perform public.cancelar_aviso(s_justa);
  if (select count(*) from public.avisos where sesion_id = s_justa) <> 0 then raise exception 'no quitó el aviso'; end if;
  perform public.t_falla(format($$select public.cancelar_aviso(%L)$$, s_tarde), 'quitar aviso a menos de 2 h');
  -- Privacidad: el alumno ve solo lo suyo.
  if (select count(*) from public.avisos) <> 1 then raise exception 'alumno ve avisos ajenos'; end if;
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  perform public.t_falla(format($$select public.avisar_ausencia(%L)$$, s_futura), 'profesor avisa');
  if (select count(*) from public.avisos) <> 0 then raise exception 'profesor lee avisos'; end if;
  if (select count(*) from public.asistencias) <> 0 then raise exception 'profesor lee asistencias'; end if;
  reset role;

  -- T6: lista de una sesión futura (lectura permitida): a3 ausente con aviso, a4 presente.
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  select count(*) into n from public.obtener_lista(s_futura) where clase = 'alumno';
  if n <> 2 then raise exception 'lista: esperados 2 alumnos, hay %', n; end if;
  if (select estado || con_aviso::text from public.obtener_lista(s_futura) where nombre = 'Alumno A') <> 'ausentetrue' then raise exception 'a3 no viene ausente con aviso'; end if;
  if (select estado || con_aviso::text from public.obtener_lista(s_futura) where nombre = 'Alumno A4') <> 'presentefalse' then raise exception 'a4 no viene presente'; end if;
  perform public.t_falla(format($$select * from public.obtener_lista(%L)$$, s_otra), 'profesor lee lista ajena');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a3');
  perform public.t_falla(format($$select * from public.obtener_lista(%L)$$, s_futura), 'alumno lee lista');
  reset role;

  -- T7: guardar lista.
  insert into public.avisos (alumno_id, sesion_id) values ('00000000-0000-0000-0000-0000000000a3', s_pasada);
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[]')$$, s_futura), 'lista de sesión futura (CA4)');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[]')$$, s_cancel), 'lista de sesión cancelada (CA5)');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[]')$$, s_vieja), 'profesor fuera de plazo (CA7)');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[]')$$, s_otra), 'profesor de otra sesión');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[{"alumno_id":"00000000-0000-0000-0000-0000000000a3","estado":"presente"},{"alumno_id":"00000000-0000-0000-0000-0000000000a3","estado":"ausente"}]')$$, s_pasada), 'alumno repetido (CA3)');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[{"alumno_id":"00000000-0000-0000-0000-0000000000a3","estado":"tarde"}]')$$, s_pasada), 'estado tarde');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[{"alumno_id":"00000000-0000-0000-0000-0000000000b3","estado":"presente"}]')$$, s_pasada), 'alumno ajeno a la sesión');
  -- La lista real manda: a3 avisó pero se marca presente; a4 ausente sin aviso.
  perform public.guardar_lista(s_pasada, '[{"alumno_id":"00000000-0000-0000-0000-0000000000a3","estado":"presente"},{"alumno_id":"00000000-0000-0000-0000-0000000000a4","estado":"ausente"}]');
  reset role;
  if (select estado::text || con_aviso::text from public.asistencias where sesion_id = s_pasada and alumno_id = '00000000-0000-0000-0000-0000000000a3') <> 'presentefalse' then raise exception 'a3: la lista real no mandó'; end if;
  if (select estado::text || con_aviso::text from public.asistencias where sesion_id = s_pasada and alumno_id = '00000000-0000-0000-0000-0000000000a4') <> 'ausentefalse' then raise exception 'a4 ausente sin aviso incorrecto'; end if;
  if (select count(*) from public.auditoria where tabla = 'asistencias') <> 0 then raise exception 'auditó la primera vez'; end if;
  -- Corrección dentro de plazo: queda auditada con el valor anterior (CA6).
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  perform public.guardar_lista(s_pasada, '[{"alumno_id":"00000000-0000-0000-0000-0000000000a3","estado":"ausente"},{"alumno_id":"00000000-0000-0000-0000-0000000000a4","estado":"ausente"}]');
  reset role;
  if (select con_aviso from public.asistencias where sesion_id = s_pasada and alumno_id = '00000000-0000-0000-0000-0000000000a3') is not true then raise exception 'a3 ausente debería llevar aviso'; end if;
  select count(*) into n from public.auditoria where tabla = 'asistencias' and registro like s_pasada::text || '%' and antes ->> 'estado' = 'presente' and usuario = '00000000-0000-0000-0000-0000000000a2';
  if n <> 1 then raise exception 'corrección sin auditoría (%).', n; end if;
  -- Guardar sin cambios no audita ni duplica filas.
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  perform public.guardar_lista(s_pasada, '[{"alumno_id":"00000000-0000-0000-0000-0000000000a3","estado":"ausente"},{"alumno_id":"00000000-0000-0000-0000-0000000000a4","estado":"ausente"}]');
  reset role;
  if (select count(*) from public.auditoria where tabla = 'asistencias') <> 1 then raise exception 'auditó sin cambios'; end if;
  if (select count(*) from public.asistencias where sesion_id = s_pasada) <> 2 then raise exception 'filas duplicadas'; end if;

  -- Fuera de plazo (30 h): Dean y Rector sí; Rector no dentro de plazo; Dean B no.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  perform public.guardar_lista(s_vieja, '[{"alumno_id":"00000000-0000-0000-0000-0000000000a4","estado":"presente"}]');
  perform public.guardar_lista(s_pasada, '[{"alumno_id":"00000000-0000-0000-0000-0000000000a4","estado":"presente"}]'); -- Dean en cualquier momento
  perform public.t_falla(format($$select public.guardar_lista(%L, '[]')$$, s_futura), 'dean en sesión futura');
  reset role;
  perform public.t_como('00000000-0000-0000-0000-000000000001');
  perform public.guardar_lista(s_vieja, '[{"alumno_id":"00000000-0000-0000-0000-0000000000a4","estado":"ausente"}]');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[]')$$, s_pasada), 'rector dentro de plazo');
  reset role;
  if (select count(*) from public.auditoria where tabla = 'asistencias' and (despues ->> 'fuera_de_plazo')::boolean) < 1 then raise exception 'sin auditoría fuera de plazo'; end if;
  perform public.t_como('00000000-0000-0000-0000-0000000000b1');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[]')$$, s_vieja), 'dean B guarda lista de A');
  perform public.t_falla(format($$select * from public.obtener_lista(%L)$$, s_vieja), 'dean B lee lista de A');
  reset role;

  -- Plazo configurable: con 48 h el profesor sí corrige la sesión de 30 h.
  update public.config set valor = '48' where clave = 'plazo_correccion_horas';
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  perform public.guardar_lista(s_vieja, '[{"alumno_id":"00000000-0000-0000-0000-0000000000a4","estado":"presente"}]');
  reset role;
  update public.config set valor = '24' where clave = 'plazo_correccion_horas';

  -- T8: invitados.
  perform public.t_como('00000000-0000-0000-0000-0000000000a1');
  v_inv2 := public.registrar_invitado(s_futura, 'Luis Gil', 'Luis@Correo.es', '600 123 456');
  perform public.t_falla(format($$select public.registrar_invitado(%L, 'Otro', 'luis@correo.es', '611111111')$$, s_futura), 'correo repetido (CA9)');
  perform public.t_falla(format($$select public.registrar_invitado(%L, 'Otro', 'otro@correo.es', '+34 600-123-456')$$, s_futura), 'teléfono repetido (CA9)');
  perform public.t_falla(format($$select public.registrar_invitado(%L, 'X', 'x@correo.es', '123')$$, s_futura), 'teléfono corto');
  perform public.t_falla(format($$select public.registrar_invitado(%L, 'X', 'x@correo.es', '622222222')$$, s_otra_fecha), 'invitado en sesión de un día pasado');
  if (select count(*) from public.invitados_sin_apuntar()) <> 1 then raise exception 'sin apuntar: esperado 1'; end if;
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000b1');
  perform public.t_falla(format($$select public.registrar_invitado(%L, 'Y', 'y@correo.es', '633333333')$$, s_futura), 'dean B registra invitado en A');
  if (select count(*) from public.invitados_sin_apuntar()) <> 0 then raise exception 'dean B ve invitados de A'; end if;
  reset role;
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  perform public.t_falla(format($$select public.registrar_invitado(%L, 'Z', 'z@correo.es', '644444444')$$, s_futura), 'profesor registra invitado');
  perform public.t_falla($$select * from public.invitados_sin_apuntar()$$, 'profesor ve invitados sin apuntar');
  if (select count(*) from public.invitados) <> 0 then raise exception 'profesor lee la tabla invitados'; end if;
  reset role;

  -- Invitado en una sesión pasada: el menor necesita consentimiento y contacto (CA10).
  insert into public.invitados (id, academia_id, sesion_id, nombre, correo, telefono)
    values (inv, 'aaaaaaaa-0000-0000-0000-00000000000a', s_pasada, 'Menor Prueba', 'menor@prueba.es', '655555555');
  perform public.t_como('00000000-0000-0000-0000-0000000000a2');
  perform public.t_falla(format($$select public.guardar_lista(%L, '[]', '[{"invitado_id":"%s","asistio":true,"es_menor":true}]')$$, s_pasada, inv), 'menor sin tutor (CA10)');
  perform public.guardar_lista(s_pasada, '[]', format('[{"invitado_id":"%s","asistio":true,"es_menor":true,"tutor_consentimiento":true,"tutor_contacto":"600999888"}]', inv)::jsonb);
  select count(*) into n from public.obtener_lista(s_pasada) where clase = 'invitado' and asistio and es_menor;
  if n <> 1 then raise exception 'el invitado no aparece en la lista'; end if;
  perform public.t_falla(format($$select public.guardar_lista(%L, '[]', '[{"invitado_id":"%s","asistio":true}]')$$, s_vieja, inv), 'invitado de otra sesión');
  reset role;

  -- Anónimo: nada.
  set local role anon;
  perform public.t_falla($$select count(*) from public.asistencias$$, 'anon lee asistencias');
  perform public.t_falla($$select count(*) from public.invitados$$, 'anon lee invitados');
  reset role;
end $t$;

select 'TODAS LAS PRUEBAS DE LA SPEC 003 PASAN' as resultado;
rollback;
