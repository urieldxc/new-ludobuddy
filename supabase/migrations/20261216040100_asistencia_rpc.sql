-- Spec 003, T5 a T8: avisos del alumno, lista, correcciones con auditoría e invitados.

-- Alumnos con matrícula vigente la semana de la sesión (misma regla que src/domain/suscripcion.ts).
-- Auxiliar interna: sin comprobación de permisos, no se expone.
create function public.matriculados_de_sesion(p_sesion uuid)
returns table (alumno_id uuid, nombre text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.nombre
    from public.sesiones s
    join public.matriculas m on m.clase_id = s.clase_id
    join public.perfiles p on p.id = m.alumno_id
   where s.id = p_sesion
     and p.estado = 'activo'
     and date_trunc('week', s.fecha) >= date_trunc('week', m.desde)
     and (m.hasta is null or date_trunc('week', s.fecha) < date_trunc('week', m.hasta));
$$;
revoke all on function public.matriculados_de_sesion(uuid) from public, anon, authenticated;

----------------------------------------------------------------------------
-- T5: avisos del alumno. Hasta 2 horas antes del inicio, inclusive (RN25, CA1, CA2).
----------------------------------------------------------------------------
create function public.cambiar_aviso(p_sesion uuid, p_avisar boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  s public.sesiones;
begin
  if public.rol_actual() is distinct from 'alumno' then
    raise exception 'Solo los alumnos pueden avisar de su ausencia' using errcode = '42501';
  end if;
  select * into s from public.sesiones where id = p_sesion;
  if not found or s.estado <> 'activa' then
    raise exception 'La sesión no existe o está cancelada' using errcode = '22023';
  end if;
  if not exists (select 1 from public.matriculados_de_sesion(p_sesion) where alumno_id = v_yo) then
    raise exception 'No estás matriculado en esta sesión' using errcode = '42501';
  end if;
  if now() > s.inicio - interval '2 hours' then
    raise exception 'AVISO_TARDE: faltan menos de 2 horas; comunícaselo al profesor' using errcode = '22023';
  end if;
  if p_avisar then
    insert into public.avisos (alumno_id, sesion_id) values (v_yo, p_sesion) on conflict do nothing;
  else
    delete from public.avisos where alumno_id = v_yo and sesion_id = p_sesion;
  end if;
end;
$$;

create function public.avisar_ausencia(p_sesion uuid)
returns void language sql security definer set search_path = ''
as $$ select public.cambiar_aviso(p_sesion, true); $$;

create function public.cancelar_aviso(p_sesion uuid)
returns void language sql security definer set search_path = ''
as $$ select public.cambiar_aviso(p_sesion, false); $$;

----------------------------------------------------------------------------
-- Permiso de lista (R5, CA4, CA5, CA7): misma regla que src/domain/plazos.ts.
-- Devuelve si la fila es una corrección fuera de plazo; falla si no puede.
----------------------------------------------------------------------------
create function public.exigir_permiso_lista(p_sesion uuid, p_escribir boolean)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  s public.sesiones;
  c public.clases;
  v_rol public.rol_usuario := public.rol_actual();
  v_yo uuid := (select auth.uid());
  v_asignado boolean;
  v_fuera boolean;
begin
  select * into s from public.sesiones where id = p_sesion;
  if not found then raise exception 'La sesión no existe' using errcode = '22023'; end if;
  select * into c from public.clases where id = s.clase_id;
  v_asignado := coalesce(c.profesor_id = v_yo or s.sustituto_id = v_yo, false);
  v_fuera := now() > s.inicio + make_interval(hours => public.plazo_correccion_horas());

  -- Lectura: titular, sustituto, Dean de la academia y Rector.
  if not (
    v_rol = 'rector'
    or (v_rol = 'dean' and public.academia_actual() = c.academia_id)
    or (v_rol = 'profesor' and v_asignado)
  ) then
    raise exception 'No tienes permiso sobre esta sesión' using errcode = '42501';
  end if;
  if not p_escribir then return v_fuera; end if;

  if s.estado = 'cancelada' then
    raise exception 'LISTA_CANCELADA: la sesión está cancelada' using errcode = '22023';
  end if;
  if now() < s.inicio then
    raise exception 'LISTA_FUTURA: la sesión aún no ha empezado' using errcode = '22023';
  end if;
  if v_rol = 'profesor' and v_fuera then
    raise exception 'LISTA_FUERA_DE_PLAZO: solo el Dean o el Rector pueden corregirla' using errcode = '42501';
  end if;
  if v_rol = 'rector' and not v_fuera then
    raise exception 'El Rector solo corrige listas fuera de plazo' using errcode = '42501';
  end if;
  return v_fuera;
end;
$$;

----------------------------------------------------------------------------
-- T6: lista de una sesión. El profesor solo recibe nombre y estado (RN16).
----------------------------------------------------------------------------
create function public.obtener_lista(p_sesion uuid)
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
           coalesce(a.estado::text, case when av.id is not null then 'ausente' else 'presente' end),
           coalesce(a.con_aviso, av.id is not null),
           a.id is not null,
           coalesce(a.tipo::text, 'regular'),
           null::boolean, null::boolean, null::boolean, null::text
      from (
        select alumno_id from public.matriculados_de_sesion(p_sesion)
        union
        select alumno_id from public.asistencias where sesion_id = p_sesion
      ) q
      join public.perfiles p on p.id = q.alumno_id
      left join public.asistencias a on a.sesion_id = p_sesion and a.alumno_id = p.id
      left join public.avisos av on av.sesion_id = p_sesion and av.alumno_id = p.id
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

----------------------------------------------------------------------------
-- T7: guardar la lista. Un estado por alumno (CA3); cambios sobre lo ya guardado, auditados (CA6).
----------------------------------------------------------------------------
create function public.guardar_lista(p_sesion uuid, p_alumnos jsonb, p_invitados jsonb default '[]'::jsonb)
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
begin
  v_fuera := public.exigir_permiso_lista(p_sesion, true);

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
    ) then
      raise exception 'El alumno % no pertenece a esta sesión', f.alumno_id using errcode = '22023';
    end if;
    -- La marca "con aviso" solo existe si el alumno avisó y está ausente; la lista real manda (R11).
    v_aviso := v_estado = 'ausente'
      and exists (select 1 from public.avisos where sesion_id = p_sesion and alumno_id = f.alumno_id::uuid);

    select * into antes from public.asistencias where sesion_id = p_sesion and alumno_id = f.alumno_id::uuid;
    insert into public.asistencias (sesion_id, alumno_id, estado, con_aviso, registrado_por)
    values (p_sesion, f.alumno_id::uuid, v_estado, v_aviso, v_yo)
    on conflict (sesion_id, alumno_id) do update
      set estado = excluded.estado, con_aviso = excluded.con_aviso, actualizado_en = now()
      where (public.asistencias.estado, public.asistencias.con_aviso) is distinct from (excluded.estado, excluded.con_aviso);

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

----------------------------------------------------------------------------
-- T8: invitados a clase de prueba (Dean o Rector). Un correo y un teléfono, una sola prueba (CA9).
----------------------------------------------------------------------------
create function public.normalizar_telefono(p_telefono text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when d like '0034%' then substr(d, 5)
    when d like '34%' and length(d) = 11 then substr(d, 3)
    else d
  end
  from (select regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g') as d) x;
$$;

create function public.registrar_invitado(p_sesion uuid, p_nombre text, p_correo text, p_telefono text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.sesiones;
  v_academia uuid;
  v_correo text := lower(btrim(coalesce(p_correo, '')));
  v_telefono text := public.normalizar_telefono(p_telefono);
  v_id uuid;
begin
  select * into s from public.sesiones where id = p_sesion;
  if not found then raise exception 'La sesión no existe' using errcode = '22023'; end if;
  v_academia := public.academia_de_clase(s.clase_id);
  perform public.exigir_gestion(v_academia);
  if s.estado <> 'activa' or s.fecha < (now() at time zone 'Europe/Madrid')::date then
    raise exception 'La sesión no admite invitados' using errcode = '22023';
  end if;
  if btrim(coalesce(p_nombre, '')) = '' or v_correo !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(v_telefono) < 9 then
    raise exception 'Faltan datos válidos del invitado' using errcode = '22023';
  end if;
  begin
    insert into public.invitados (academia_id, sesion_id, nombre, correo, telefono, creado_por)
    values (v_academia, p_sesion, btrim(p_nombre), v_correo, v_telefono, (select auth.uid()))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'INVITADO_REPETIDO: ya hay un invitado con ese correo o teléfono' using errcode = '23505';
  end;
  return v_id;
end;
$$;

-- "Clases de prueba sin apuntar" (R12): invitados que aún no tienen cuenta de alumno.
create function public.invitados_sin_apuntar(p_academia uuid default null)
returns table (id uuid, academia_id uuid, nombre text, correo text, telefono text, dia date, asistio boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_academia uuid := case when public.rol_actual() = 'dean' then public.academia_actual() else p_academia end;
begin
  if public.rol_actual() is null or public.rol_actual() not in ('dean', 'rector') then
    raise exception 'No tienes permiso' using errcode = '42501';
  end if;
  return query
    select i.id, i.academia_id, i.nombre, i.correo, i.telefono, s.fecha, ai.asistio
      from public.invitados i
      join public.sesiones s on s.id = i.sesion_id
      left join public.asistencia_invitados ai on ai.invitado_id = i.id
     where (v_academia is null or i.academia_id = v_academia)
       and not exists (select 1 from public.perfiles p where lower(p.correo) = i.correo and p.rol = 'alumno')
     order by s.fecha desc, i.nombre;
end;
$$;

revoke all on function public.cambiar_aviso(uuid, boolean) from public, anon, authenticated;
revoke all on function public.exigir_permiso_lista(uuid, boolean) from public, anon, authenticated;
revoke all on function public.avisar_ausencia(uuid) from public, anon;
revoke all on function public.cancelar_aviso(uuid) from public, anon;
revoke all on function public.obtener_lista(uuid) from public, anon;
revoke all on function public.guardar_lista(uuid, jsonb, jsonb) from public, anon;
revoke all on function public.registrar_invitado(uuid, text, text, text) from public, anon;
revoke all on function public.invitados_sin_apuntar(uuid) from public, anon;
grant execute on function public.avisar_ausencia(uuid) to authenticated;
grant execute on function public.cancelar_aviso(uuid) to authenticated;
grant execute on function public.obtener_lista(uuid) to authenticated;
grant execute on function public.guardar_lista(uuid, jsonb, jsonb) to authenticated;
grant execute on function public.registrar_invitado(uuid, text, text, text) to authenticated;
grant execute on function public.invitados_sin_apuntar(uuid) to authenticated;
