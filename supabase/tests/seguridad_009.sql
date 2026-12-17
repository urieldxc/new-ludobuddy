-- Pruebas de seguridad y reglas de la spec 009 (formas, armas y rangos).
-- Dentro de una transacción con ROLLBACK:
--   npx supabase db query --remote --yes -f supabase/tests/seguridad_009.sql
begin;

insert into public.academias (id, nombre, ciudad) values
  ('aaaaaaaa-0000-0000-0000-00000000009a', 'Test 009 A', 'Valencia'),
  ('bbbbbbbb-0000-0000-0000-00000000009b', 'Test 009 B', 'Castellón');

insert into auth.users (id, email, raw_user_meta_data)
select id::uuid, correo, jsonb_build_object(
  'rol', rol, 'academia_id', academia, 'nombre', nombre, 'telefono', '600000000', 'nacimiento', '1990-01-01')
from (values
  ('00000000-0000-0000-0000-000000000901', 'rector@t009.es', 'alumno', 'aaaaaaaa-0000-0000-0000-00000000009a', 'Rector'),
  ('00000000-0000-0000-0000-0000000009a1', 'deana@t009.es', 'dean', 'aaaaaaaa-0000-0000-0000-00000000009a', 'Dean A'),
  ('00000000-0000-0000-0000-0000000009b1', 'deanb@t009.es', 'dean', 'bbbbbbbb-0000-0000-0000-00000000009b', 'Dean B'),
  ('00000000-0000-0000-0000-0000000009a2', 'profa@t009.es', 'profesor', 'aaaaaaaa-0000-0000-0000-00000000009a', 'Prof A'),
  ('00000000-0000-0000-0000-0000000009b2', 'profb@t009.es', 'profesor', 'bbbbbbbb-0000-0000-0000-00000000009b', 'Prof B'),
  ('00000000-0000-0000-0000-0000000009a3', 'alua@t009.es', 'alumno', 'aaaaaaaa-0000-0000-0000-00000000009a', 'Alumno A'),
  ('00000000-0000-0000-0000-0000000009a4', 'alua2@t009.es', 'alumno', 'aaaaaaaa-0000-0000-0000-00000000009a', 'Alumno A2'),
  ('00000000-0000-0000-0000-0000000009b3', 'alub@t009.es', 'alumno', 'bbbbbbbb-0000-0000-0000-00000000009b', 'Alumno B')
) v(id, correo, rol, academia, nombre);

update public.perfiles set rol = 'rector', academia_id = null where id = '00000000-0000-0000-0000-000000000901';
update public.perfiles set estado = 'activo' where correo like '%@t009.es';

-- Una clase de Prof A con Alumno A matriculado; Alumno A2 no está en ninguna.
insert into public.clases (id, academia_id, nombre, dia, hora, profesor_id, forma) values
  ('cccccccc-0000-0000-0000-000000000091', 'aaaaaaaa-0000-0000-0000-00000000009a', 'Clase 009 A', 1, '18:00',
   '00000000-0000-0000-0000-0000000009a2', 'F1');
insert into public.matriculas (alumno_id, clase_id, desde) values
  ('00000000-0000-0000-0000-0000000009a3', 'cccccccc-0000-0000-0000-000000000091', current_date - 30);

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

-- Cuenta lo que devuelve una consulta (sobre las pruebas) viéndola como esa persona.
create function public.t_n(p_id uuid, p_sql text, p_esperadas int, p_msg text) returns void language plpgsql as $f$
declare
  n int;
begin
  perform public.t_como(p_id);
  execute 'select count(*) from (' || p_sql || ') q' into n;
  reset role;
  if n <> p_esperadas then
    raise exception '%: ve % y esperaba %', p_msg, n, p_esperadas;
  end if;
end $f$;

do $t$
declare
  rector uuid := '00000000-0000-0000-0000-000000000901';
  dean_a uuid := '00000000-0000-0000-0000-0000000009a1';
  dean_b uuid := '00000000-0000-0000-0000-0000000009b1';
  prof_a uuid := '00000000-0000-0000-0000-0000000009a2';
  prof_b uuid := '00000000-0000-0000-0000-0000000009b2';
  a3 uuid := '00000000-0000-0000-0000-0000000009a3';
  a4 uuid := '00000000-0000-0000-0000-0000000009a4';
  b3 uuid := '00000000-0000-0000-0000-0000000009b3';
  v_f2 uuid;
  v_rango uuid;
  v_otra uuid;
  v_nivel record;
  n int;
  niveles text := $s$select * from public.niveles_visibles() n where n.nombre like 'Alumno%'$s$;
begin
  -- Valores por defecto (R1): F1 y Novizzio.
  perform public.t_como(a3);
  select * into v_nivel from public.niveles_visibles();
  reset role;
  if v_nivel.formas <> array['F1']::public.forma_codigo[] or v_nivel.rango <> 'novizzio' then
    raise exception 'R1: por defecto debe ser F1 y Novizzio';
  end if;

  -- R15: cada uno ve a quien le toca.
  perform public.t_n(a3, niveles, 1, 'el alumno solo se ve a sí mismo');
  perform public.t_n(prof_a, niveles, 1, 'el profesor solo ve a los matriculados en sus clases');
  perform public.t_n(prof_b, niveles, 0, 'el otro profesor no ve a nadie');
  perform public.t_n(dean_a, niveles, 2, 'Dean A ve a sus dos alumnos');
  perform public.t_n(dean_b, niveles, 1, 'Dean B solo ve al suyo');
  perform public.t_n(rector, niveles, 3, 'el Rector ve a todos');

  -- CA6: nadie escribe directamente, y las propuestas no se leen sin RPC.
  perform public.t_como(a3);
  perform public.t_falla(format('insert into public.alumno_formas (alumno_id, forma) values (%L, ''F5D'')', a3), 'alumno se da una forma');
  perform public.t_falla(format('insert into public.alumno_rangos (alumno_id, rango) values (%L, ''cavaliere'')', a3), 'alumno se da un rango');
  perform public.t_falla('update public.clases set forma = ''F5L''', 'alumno cambia una forma de clase');
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''forma'', ''F2'')', 'el alumno propone');
  perform public.t_falla('select public.ajustar_nivel(''' || a3 || ''', array[''F5L'']::public.forma_codigo[], ''cavaliere'')', 'el alumno se ajusta');
  reset role;
  perform public.t_como(dean_a);
  perform public.t_falla(format('update public.alumno_formas set forma = ''F5L'' where alumno_id = %L', a3), 'el Dean escribe directo');
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''forma'', ''F2'')', 'el Dean propone');
  reset role;

  -- CA2, R7: el profesor propone solo para alumnos de sus clases.
  perform public.t_como(prof_a);
  v_f2 := public.proponer_ascenso(a3, 'forma', 'F2');
  perform public.t_falla('select public.proponer_ascenso(''' || a4 || ''', ''forma'', ''F2'')', 'alumno que no es de sus clases');
  perform public.t_falla('select public.proponer_ascenso(''' || b3 || ''', ''forma'', ''F2'')', 'alumno de otra academia');
  -- R10: no dos de lo mismo.
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''forma'', ''F2'')', 'R10 segunda F2');
  -- CA7: sin saltos.
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''forma'', ''Ypsilon'')', 'CA7 salto a Ypsilon');
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''forma'', ''F3D'')', 'CA8 arma sin Ypsilon');
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''rango'', null, ''academico'')', 'CA7 salto de rango');
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''forma'', null, ''iniziato'')', 'tipo y destino no coinciden');
  v_rango := public.proponer_ascenso(a3, 'rango', null, 'iniziato');
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''rango'', null, ''iniziato'')', 'R10 segundo rango');
  reset role;
  -- El alumno sigue como estaba hasta que se aprueba (R9).
  select count(*) into n from public.alumno_formas where alumno_id = a3;
  if n <> 0 then raise exception 'R9: cambió antes de aprobar'; end if;

  -- Quién ve las propuestas.
  perform public.t_n(prof_a, 'select * from public.ascensos_visibles()', 2, 'el profesor ve las suyas');
  perform public.t_n(prof_b, 'select * from public.ascensos_visibles()', 0, 'otro profesor no ve las ajenas');
  perform public.t_n(dean_a, 'select * from public.ascensos_visibles()', 2, 'Dean A ve las de su academia');
  perform public.t_n(dean_b, 'select * from public.ascensos_visibles()', 0, 'CA5 Dean B no ve las de A');
  perform public.t_n(rector, 'select * from public.ascensos_visibles()', 2, 'el Rector las ve todas');
  perform public.t_n(a3, 'select * from public.ascensos_visibles()', 0, 'el alumno no ve propuestas');
  perform public.t_como(a3);
  perform public.t_falla('select * from public.propuestas_ascenso', 'leer la tabla de propuestas');
  reset role;

  -- CA5: ámbito de la aprobación.
  perform public.t_como(dean_b);
  perform public.t_falla(format('select public.aprobar_ascenso(%L)', v_f2), 'CA5 Dean B aprueba en A');
  perform public.t_falla(format('select public.rechazar_ascenso(%L)', v_f2), 'CA5 Dean B rechaza en A');
  reset role;
  perform public.t_como(prof_a);
  perform public.t_falla(format('select public.aprobar_ascenso(%L)', v_f2), 'el profesor aprueba');
  reset role;
  perform public.t_como(a3);
  perform public.t_falla(format('select public.aprobar_ascenso(%L)', v_f2), 'el alumno aprueba');
  reset role;

  -- CA3: rechazar con motivo.
  perform public.t_como(dean_a);
  perform public.rechazar_ascenso(v_rango, 'Todavía no');
  perform public.t_falla(format('select public.aprobar_ascenso(%L)', v_rango), 'aprobar una ya rechazada');
  reset role;
  select count(*) into n from public.propuestas_ascenso where id = v_rango and estado = 'rechazada' and motivo = 'Todavía no';
  if n <> 1 then raise exception 'CA3: no queda rechazada con motivo'; end if;
  if (select rango from public.alumno_rangos where alumno_id = a3) is not null then
    raise exception 'CA3: el rango cambió';
  end if;

  -- CA3 de nuevo con aprobar: F2.
  perform public.t_como(dean_a);
  perform public.aprobar_ascenso(v_f2);
  reset role;
  if public.formas_de(a3) <> array['F2']::public.forma_codigo[] then raise exception 'CA3: no pasa a F2'; end if;
  select count(*) into n from public.auditoria where tabla = 'niveles' and registro = a3::text and usuario = dean_a;
  if n <> 1 then raise exception 'R11: no queda en auditoria'; end if;

  -- El Rector aprueba cualquier academia: rango tras F2 y después Ypsilon y F3L (R2, R3).
  perform public.t_como(prof_a);
  v_rango := public.proponer_ascenso(a3, 'rango', null, 'iniziato');
  v_otra := public.proponer_ascenso(a3, 'forma', 'Ypsilon');
  reset role;
  perform public.t_como(rector);
  perform public.aprobar_ascenso(v_rango);
  perform public.aprobar_ascenso(v_otra);
  reset role;
  if public.rango_de(a3) <> 'iniziato' then raise exception 'el rango no sube'; end if;
  if public.formas_de(a3) <> array['Ypsilon']::public.forma_codigo[] then raise exception 'no pasa a Ypsilon'; end if;

  -- Cancelar: solo quien propuso.
  perform public.t_como(prof_a);
  v_otra := public.proponer_ascenso(a3, 'forma', 'F3L');
  reset role;
  perform public.t_como(prof_b);
  perform public.t_falla(format('select public.cancelar_ascenso(%L)', v_otra), 'cancelar la de otro');
  reset role;
  perform public.t_como(prof_a);
  perform public.cancelar_ascenso(v_otra);
  perform public.t_falla(format('select public.cancelar_ascenso(%L)', v_otra), 'cancelar dos veces');
  v_otra := public.proponer_ascenso(a3, 'forma', 'F3L');
  reset role;
  perform public.t_como(dean_a);
  perform public.aprobar_ascenso(v_otra);
  reset role;
  if public.formas_de(a3) <> array['F3L']::public.forma_codigo[] then raise exception 'R3: Ypsilon no abre F3L'; end if;

  -- CA8 y CA9: dagas y bastón se añaden; sable largo avanza aparte.
  perform public.t_como(prof_a);
  v_otra := public.proponer_ascenso(a3, 'forma', 'F3D');
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''forma'', ''F4D'')', 'F4D sin F3D');
  reset role;
  perform public.t_como(dean_a);
  perform public.aprobar_ascenso(v_otra);
  reset role;
  if public.formas_de(a3) <> array['F3L', 'F3D']::public.forma_codigo[] then raise exception 'CA8: F3L y F3D a la vez'; end if;
  perform public.t_como(prof_a);
  v_otra := public.proponer_ascenso(a3, 'forma', 'F3S');
  perform public.proponer_ascenso(a3, 'forma', 'F4L');
  perform public.t_falla('select public.proponer_ascenso(''' || a3 || ''', ''forma'', ''F3D'')', 'arma que ya cursa');
  reset role;
  perform public.t_como(dean_a);
  perform public.aprobar_ascenso(v_otra);
  reset role;
  if public.formas_de(a3) <> array['F3L', 'F3S', 'F3D']::public.forma_codigo[] then raise exception 'CA9: F3S'; end if;

  -- Una propuesta pendiente que deja de ser válida no se aprueba: F4L ya no es posible si ajustan a F5L.
  perform public.t_como(dean_a);
  perform public.ajustar_nivel(a3, array['F5L', 'F3D']::public.forma_codigo[], 'academico');
  select id into v_otra from public.ascensos_visibles() where alumno_id = a3 and estado = 'pendiente' and forma = 'F4L';
  perform public.t_falla(format('select public.aprobar_ascenso(%L)', v_otra), 'aprobar una propuesta que ya no es válida');
  reset role;

  -- Ajuste directo (decisión 3): conjuntos válidos, ámbito y registro.
  perform public.t_como(dean_a);
  perform public.t_falla(format('select public.ajustar_nivel(%L, array[''F1'', ''F3L'']::public.forma_codigo[], ''novizzio'')', a3), 'básica y avanzada a la vez');
  perform public.t_falla(format('select public.ajustar_nivel(%L, array[''F3D'']::public.forma_codigo[], ''novizzio'')', a3), 'arma sin sable largo');
  perform public.t_falla(format('select public.ajustar_nivel(%L, array[''F3L'', ''F4L'']::public.forma_codigo[], ''novizzio'')', a3), 'dos formas de la misma arma');
  perform public.t_falla(format('select public.ajustar_nivel(%L, array[]::public.forma_codigo[], ''novizzio'')', a3), 'sin formas');
  perform public.t_falla(format('select public.ajustar_nivel(%L, array[''F2'']::public.forma_codigo[], ''novizzio'')', b3), 'Dean A ajusta a un alumno de B');
  perform public.t_falla(format('select public.ajustar_nivel(%L, array[''F2'']::public.forma_codigo[], ''novizzio'')', dean_b), 'ajustar a quien no es alumno');
  perform public.ajustar_nivel(a4, array['F2']::public.forma_codigo[], 'iniziato');
  reset role;
  if public.formas_de(a4) <> array['F2']::public.forma_codigo[] or public.rango_de(a4) <> 'iniziato' then
    raise exception 'el ajuste no se aplica';
  end if;
  perform public.t_como(prof_a);
  perform public.t_falla(format('select public.ajustar_nivel(%L, array[''F2'']::public.forma_codigo[], ''novizzio'')', a3), 'el profesor ajusta');
  reset role;

  -- CA10 y R12: la clase tiene forma.
  select count(*) into n from public.clases where id = 'cccccccc-0000-0000-0000-000000000091' and forma = 'F1';
  if n <> 1 then raise exception 'R12: la clase no guarda su forma'; end if;

  raise notice 'OK seguridad_009';
end $t$;

select 'OK seguridad_009' as resultado;

rollback;
