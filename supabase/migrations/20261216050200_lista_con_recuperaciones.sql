-- Spec 007, T7: obtener_lista y guardar_lista incluyen las recuperaciones (de cualquier academia) y
-- escriben los movimientos de saldo en la misma operación.

create or replace function public.obtener_lista(p_sesion uuid)
returns table (
  clase text, id uuid, nombre text, estado text, con_aviso boolean, guardado boolean,
  tipo text, asistio boolean, es_menor boolean, tutor_consentimiento boolean, tutor_contacto text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_permiso_lista(p_sesion, false);
  return query
    select 'alumno'::text, p.id, p.nombre,
           coalesce(a.estado::text, case when av.id is not null and m.alumno_id is not null then 'ausente' else 'presente' end),
           coalesce(a.con_aviso, av.id is not null and m.alumno_id is not null),
           a.id is not null,
           coalesce(a.tipo::text, case when ir.id is not null and m.alumno_id is null then 'recuperacion' else 'regular' end),
           null::boolean, null::boolean, null::boolean, null::text
      from (
        select alumno_id from public.matriculados_de_sesion(p_sesion)
        union
        select alumno_id from public.asistencias where sesion_id = p_sesion
        union
        select alumno_id from public.inscripciones_recuperacion where sesion_id = p_sesion
      ) q
      join public.perfiles p on p.id = q.alumno_id
      left join public.asistencias a on a.sesion_id = p_sesion and a.alumno_id = p.id
      left join public.avisos av on av.sesion_id = p_sesion and av.alumno_id = p.id
      left join public.inscripciones_recuperacion ir on ir.sesion_id = p_sesion and ir.alumno_id = p.id
      left join public.matriculados_de_sesion(p_sesion) m on m.alumno_id = p.id
     order by p.nombre;
  return query
    select 'invitado'::text, i.id, i.nombre, null::text, null::boolean, ai.invitado_id is not null,
           null::text, ai.asistio, ai.es_menor, ai.tutor_consentimiento, ai.tutor_contacto
      from public.invitados i
      left join public.asistencia_invitados ai on ai.invitado_id = i.id
     where i.sesion_id = p_sesion
     order by i.nombre;
end;
$$;

create or replace function public.guardar_lista(p_sesion uuid, p_alumnos jsonb, p_invitados jsonb default '[]'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  v_fuera boolean;
  f record;
  v_estado public.estado_asistencia;
  v_aviso boolean;
  antes public.asistencias;
  antes_inv public.asistencia_invitados;
  v_menor boolean;
  v_tipo public.tipo_asistencia;
  v_periodo uuid;
  v_fecha date;
  v_antes text;
  v_despues text;
begin
  v_fuera := public.exigir_permiso_lista(p_sesion, true);
  select fecha into v_fecha from public.sesiones where id = p_sesion;
  v_periodo := public.periodo_de_fecha(v_fecha);

  if jsonb_typeof(p_alumnos) <> 'array' or jsonb_typeof(coalesce(p_invitados, '[]'::jsonb)) <> 'array' then
    raise exception 'Formato de lista no válido' using errcode = '22023';
  end if;
  if (select count(*) <> count(distinct e ->> 'alumno_id') from jsonb_array_elements(p_alumnos) e) then
    raise exception 'Un alumno aparece más de una vez en la lista' using errcode = '22023';
  end if;

  for f in select e ->> 'alumno_id' as alumno_id, e ->> 'estado' as estado from jsonb_array_elements(p_alumnos) e loop
    if f.estado not in ('presente', 'ausente') then
      raise exception 'Estado no válido: %', f.estado using errcode = '22023';
    end if;
    v_estado := f.estado::public.estado_asistencia;
    if not (
      exists (select 1 from public.matriculados_de_sesion(p_sesion) where alumno_id = f.alumno_id::uuid)
      or exists (select 1 from public.asistencias where sesion_id = p_sesion and alumno_id = f.alumno_id::uuid)
      or exists (select 1 from public.inscripciones_recuperacion where sesion_id = p_sesion and alumno_id = f.alumno_id::uuid)
    ) then
      raise exception 'El alumno % no pertenece a esta sesión', f.alumno_id using errcode = '22023';
    end if;
    -- La marca "con aviso" solo existe si el alumno avisó y está ausente; la lista real manda (R11).
    -- Quien no está matriculado y está apuntado entra como recuperación (007 R1, R9).
    v_tipo := case
      when exists (select 1 from public.matriculados_de_sesion(p_sesion) where alumno_id = f.alumno_id::uuid) then 'regular'
      when exists (select 1 from public.asistencias where sesion_id = p_sesion and alumno_id = f.alumno_id::uuid and tipo = 'regular') then 'regular'
      else 'recuperacion' end;
    v_aviso := v_tipo = 'regular' and v_estado = 'ausente'
      and exists (select 1 from public.avisos where sesion_id = p_sesion and alumno_id = f.alumno_id::uuid);

    select * into antes from public.asistencias where sesion_id = p_sesion and alumno_id = f.alumno_id::uuid;
    insert into public.asistencias (sesion_id, alumno_id, estado, con_aviso, tipo, registrado_por)
    values (p_sesion, f.alumno_id::uuid, v_estado, v_aviso, v_tipo, v_yo)
    on conflict (sesion_id, alumno_id) do update
      set estado = excluded.estado, con_aviso = excluded.con_aviso, actualizado_en = now()
      where (public.asistencias.estado, public.asistencias.con_aviso) is distinct from (excluded.estado, excluded.con_aviso);

    -- Movimientos de saldo: solo la diferencia entre el efecto anterior y el nuevo (007 T2, R8, RN34).
    v_antes := case when antes.id is null then null
      when antes.tipo = 'regular' then (case when antes.estado = 'ausente' and antes.con_aviso then 'generado' end)
      when antes.estado = 'presente' then 'usado'
      when not antes.con_aviso then 'perdido' end;
    v_despues := case
      when v_tipo = 'regular' then (case when v_estado = 'ausente' and v_aviso then 'generado' end)
      when v_estado = 'presente' then 'usado'
      when not v_aviso then 'perdido' end;
    if v_periodo is not null and v_antes is distinct from v_despues then
      if v_antes = 'generado' then
        insert into public.movimientos_saldo (alumno_id, periodo_id, tipo, cantidad, sesion_id, creado_por)
        values (f.alumno_id::uuid, v_periodo, 'generado', -1, p_sesion, v_yo);
      elsif v_antes is not null then
        insert into public.movimientos_saldo (alumno_id, periodo_id, tipo, cantidad, sesion_id, creado_por)
        values (f.alumno_id::uuid, v_periodo, 'devuelto', 1, p_sesion, v_yo);
      end if;
      if v_despues is not null then
        insert into public.movimientos_saldo (alumno_id, periodo_id, tipo, cantidad, sesion_id, creado_por)
        values (f.alumno_id::uuid, v_periodo, v_despues::public.tipo_movimiento, 1, p_sesion, v_yo);
      end if;
    end if;

    if antes.id is not null and (antes.estado, antes.con_aviso) is distinct from (v_estado, v_aviso) then
      insert into public.auditoria (tabla, registro, antes, despues, usuario)
      values ('asistencias', p_sesion::text || '/' || f.alumno_id,
              jsonb_build_object('estado', antes.estado, 'con_aviso', antes.con_aviso),
              jsonb_build_object('estado', v_estado, 'con_aviso', v_aviso, 'fuera_de_plazo', v_fuera), v_yo);
    end if;
  end loop;

  for f in
    select (e ->> 'invitado_id')::uuid as invitado_id, coalesce((e ->> 'asistio')::boolean, false) as asistio,
           coalesce((e ->> 'es_menor')::boolean, false) as es_menor,
           (e ->> 'tutor_consentimiento')::boolean as consentimiento, e ->> 'tutor_contacto' as contacto
      from jsonb_array_elements(coalesce(p_invitados, '[]'::jsonb)) e
  loop
    if not exists (select 1 from public.invitados where id = f.invitado_id and sesion_id = p_sesion) then
      raise exception 'El invitado no pertenece a esta sesión' using errcode = '22023';
    end if;
    -- Un menor que asiste necesita el consentimiento y el contacto del tutor (R9, CA10).
    if f.asistio and f.es_menor and (f.consentimiento is not true or btrim(coalesce(f.contacto, '')) = '') then
      raise exception 'INVITADO_MENOR: faltan el consentimiento y el contacto del tutor' using errcode = '22023';
    end if;
    select * into antes_inv from public.asistencia_invitados where invitado_id = f.invitado_id;
    insert into public.asistencia_invitados (invitado_id, asistio, es_menor, tutor_consentimiento, tutor_contacto, registrado_por)
    values (f.invitado_id, f.asistio, f.es_menor, f.consentimiento, nullif(btrim(f.contacto), ''), v_yo)
    on conflict (invitado_id) do update
      set asistio = excluded.asistio, es_menor = excluded.es_menor,
          tutor_consentimiento = excluded.tutor_consentimiento, tutor_contacto = excluded.tutor_contacto,
          registrado_por = excluded.registrado_por, registrado_en = now();
    if antes_inv.invitado_id is not null and antes_inv.asistio is distinct from f.asistio then
      insert into public.auditoria (tabla, registro, antes, despues, usuario)
      values ('asistencia_invitados', f.invitado_id::text, jsonb_build_object('asistio', antes_inv.asistio),
              jsonb_build_object('asistio', f.asistio, 'fuera_de_plazo', v_fuera), v_yo);
    end if;
  end loop;
end;
$$;
