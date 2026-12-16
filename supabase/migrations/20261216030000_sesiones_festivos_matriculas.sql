-- Spec 002, T6 a T12: sesiones, festivos, matrículas, periodos, Ludosport+/federado,
-- cambio de academia y lista de alumnos para el profesor. Todo por RPC.

alter table public.sesiones add column motivo_cancelacion text
  check (motivo_cancelacion is null or motivo_cancelacion in ('festivo', 'manual'));

create table public.auditoria (
  id uuid primary key default gen_random_uuid(),
  tabla text not null,
  registro text not null,
  antes jsonb,
  despues jsonb,
  usuario uuid references public.perfiles (id),
  creado_en timestamptz not null default now()
);
alter table public.auditoria enable row level security;
create policy auditoria_rector on public.auditoria
  for select to authenticated using (public.rol_actual() = 'rector');
revoke all on public.auditoria from anon, authenticated;
grant select on public.auditoria to authenticated;

-- Rector, o Dean de esa academia.
create function public.exigir_gestion(p_academia uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.rol_actual() = 'rector' then return; end if;
  if public.rol_actual() = 'dean' and p_academia is not null
     and public.academia_actual() = p_academia then return; end if;
  raise exception 'No tienes permiso sobre esta academia' using errcode = '42501';
end;
$$;

-- La generación marca el motivo de las sesiones nacidas en festivo.
create or replace function public.generar_sesiones_clase(p_clase uuid, p_desde date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.clases;
  n integer;
begin
  select * into c from public.clases where id = p_clase;
  if not found then
    raise exception 'La clase no existe' using errcode = '22023';
  end if;

  insert into public.sesiones (clase_id, fecha, hora, inicio, estado, motivo_cancelacion)
  select
    c.id, d::date, c.hora, ((d::date + c.hora) at time zone 'Europe/Madrid'),
    case when f.id is not null then 'cancelada'::public.estado_sesion else 'activa'::public.estado_sesion end,
    case when f.id is not null then 'festivo' end
  from public.periodos p
  cross join lateral generate_series(greatest(p.inicio, p_desde)::timestamp, p.fin::timestamp, interval '1 day') d
  left join public.festivos f on f.academia_id = c.academia_id and f.fecha = d::date
  where p.fin >= p_desde
    and extract(isodow from d) = c.dia
    and extract(month from d) <> 8
  on conflict (clase_id, fecha, hora) do nothing;

  get diagnostics n = row_count;
  return n;
end;
$$;

----------------------------------------------------------------------------
-- T6: sesiones. Nunca se borran por RPC: solo se cancelan (CA3).
----------------------------------------------------------------------------
create function public.cancelar_sesion(p_sesion uuid, p_cancelar boolean default true)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.sesiones;
  c public.clases;
  v_rol public.rol_usuario := public.rol_actual();
  v_yo uuid := (select auth.uid());
begin
  select * into s from public.sesiones where id = p_sesion for update;
  if not found then raise exception 'La sesión no existe' using errcode = '22023'; end if;
  select * into c from public.clases where id = s.clase_id;

  if v_rol = 'profesor' then
    -- El profesor (titular o sustituto) puede cancelar, no reactivar.
    if not p_cancelar or (c.profesor_id is distinct from v_yo and s.sustituto_id is distinct from v_yo) then
      raise exception 'No tienes permiso sobre esta sesión' using errcode = '42501';
    end if;
  else
    perform public.exigir_gestion(c.academia_id);
  end if;

  update public.sesiones
     set estado = case when p_cancelar then 'cancelada'::public.estado_sesion else 'activa'::public.estado_sesion end,
         motivo_cancelacion = case when p_cancelar then 'manual' end
   where id = p_sesion;
end;
$$;

create function public.crear_sesion_extra(p_clase uuid, p_fecha date, p_hora time)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.clases;
  v_id uuid;
begin
  select * into c from public.clases where id = p_clase;
  if not found then raise exception 'La clase no existe' using errcode = '22023'; end if;
  perform public.exigir_gestion(c.academia_id);
  if p_fecha is null or p_hora is null then
    raise exception 'La fecha y la hora son obligatorias' using errcode = '22023';
  end if;
  insert into public.sesiones (clase_id, fecha, hora, inicio, es_extra)
  values (p_clase, p_fecha, p_hora, ((p_fecha + p_hora) at time zone 'Europe/Madrid'), true)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.asignar_sustituto(p_sesion uuid, p_sustituto uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.clases;
begin
  select cl.* into c from public.sesiones s join public.clases cl on cl.id = s.clase_id where s.id = p_sesion;
  if not found then raise exception 'La sesión no existe' using errcode = '22023'; end if;
  perform public.exigir_gestion(c.academia_id);
  if p_sustituto is not null and not exists (
    select 1 from public.perfiles
    where id = p_sustituto and rol = 'profesor' and estado = 'activo' and academia_id = c.academia_id
  ) then
    raise exception 'El sustituto no es válido para esta academia' using errcode = '22023';
  end if;
  update public.sesiones set sustituto_id = p_sustituto where id = p_sesion;
end;
$$;

----------------------------------------------------------------------------
-- T7: festivos. Cancelan (y al quitarlos reactivan) las sesiones de ese día en la academia.
----------------------------------------------------------------------------
create function public.anadir_festivo(p_academia uuid, p_fecha date, p_nombre text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_academia uuid := case when public.rol_actual() = 'dean' then public.academia_actual() else p_academia end;
  v_id uuid;
begin
  perform public.exigir_gestion(v_academia);
  if p_fecha is null then raise exception 'La fecha es obligatoria' using errcode = '22023'; end if;
  insert into public.festivos (academia_id, fecha, nombre)
  values (v_academia, p_fecha, nullif(btrim(p_nombre), ''))
  returning id into v_id;
  update public.sesiones s
     set estado = 'cancelada', motivo_cancelacion = 'festivo'
    from public.clases c
   where c.id = s.clase_id and c.academia_id = v_academia and s.fecha = p_fecha
     and s.estado = 'activa';
  return v_id;
end;
$$;

create function public.quitar_festivo(p_festivo uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.festivos;
begin
  select * into f from public.festivos where id = p_festivo;
  if not found then raise exception 'El festivo no existe' using errcode = '22023'; end if;
  perform public.exigir_gestion(f.academia_id);
  delete from public.festivos where id = p_festivo;
  -- Solo se reactivan las canceladas por el festivo, no las canceladas a mano.
  update public.sesiones s
     set estado = 'activa', motivo_cancelacion = null
    from public.clases c
   where c.id = s.clase_id and c.academia_id = f.academia_id and s.fecha = f.fecha
     and s.estado = 'cancelada' and s.motivo_cancelacion = 'festivo';
end;
$$;

----------------------------------------------------------------------------
-- T8: matrículas y baja de alumno.
----------------------------------------------------------------------------
create function public.matricular(p_alumno uuid, p_clase uuid, p_desde date default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.clases;
  v_id uuid;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  select * into c from public.clases where id = p_clase and activa;
  if not found then raise exception 'La clase no existe o está desactivada' using errcode = '22023'; end if;
  perform public.exigir_gestion(c.academia_id);
  if not exists (
    select 1 from public.perfiles
    where id = p_alumno and rol = 'alumno' and estado = 'activo' and academia_id = c.academia_id
  ) then
    raise exception 'El alumno no es válido para esta academia' using errcode = '22023';
  end if;
  insert into public.matriculas (alumno_id, clase_id, desde)
  values (p_alumno, p_clase, coalesce(p_desde, v_hoy))
  returning id into v_id;
  return v_id;
end;
$$;

create function public.desmatricular(p_alumno uuid, p_clase uuid, p_hasta date default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.matriculas;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  select * into m from public.matriculas where alumno_id = p_alumno and clase_id = p_clase and hasta is null for update;
  if not found then raise exception 'No hay una matrícula abierta' using errcode = '22023'; end if;
  perform public.exigir_gestion(public.academia_de_clase(p_clase));
  if coalesce(p_hasta, v_hoy) <= m.desde then
    delete from public.matriculas where id = m.id; -- nunca llegó a regir
  else
    update public.matriculas set hasta = coalesce(p_hasta, v_hoy) where id = m.id;
  end if;
end;
$$;

create function public.baja_alumno(p_alumno uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.perfiles;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  select * into a from public.perfiles where id = p_alumno and rol = 'alumno' for update;
  if not found then raise exception 'El alumno no existe' using errcode = '22023'; end if;
  perform public.exigir_gestion(a.academia_id);
  if a.estado <> 'activo' then raise exception 'La cuenta no está activa' using errcode = '22023'; end if;
  update public.perfiles set estado = 'desactivado', actualizado_en = now() where id = p_alumno;
  update auth.users set banned_until = 'infinity'::timestamptz where id = p_alumno;
  -- Deja de aparecer en listas futuras; el historial se conserva (RN14, CA6).
  delete from public.matriculas where alumno_id = p_alumno and hasta is null and desde >= v_hoy;
  update public.matriculas set hasta = v_hoy where alumno_id = p_alumno and hasta is null;
end;
$$;

----------------------------------------------------------------------------
-- T9: periodos (Rector). Las matrículas abiertas continúan solas en el periodo nuevo (R9).
----------------------------------------------------------------------------
create function public.crear_periodo(p_nombre text, p_inicio date, p_fin date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  c record;
begin
  if public.rol_actual() is distinct from 'rector' then
    raise exception 'Solo el Rector configura los periodos' using errcode = '42501';
  end if;
  insert into public.periodos (nombre, inicio, fin) values (btrim(p_nombre), p_inicio, p_fin)
  returning id into v_id;
  for c in select id from public.clases where activa loop
    perform public.generar_sesiones_clase(c.id, p_inicio);
  end loop;
  return v_id;
end;
$$;

create function public.editar_periodo(p_id uuid, p_nombre text, p_inicio date, p_fin date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
begin
  if public.rol_actual() is distinct from 'rector' then
    raise exception 'Solo el Rector configura los periodos' using errcode = '42501';
  end if;
  update public.periodos set nombre = btrim(p_nombre), inicio = p_inicio, fin = p_fin where id = p_id;
  if not found then raise exception 'El periodo no existe' using errcode = '22023'; end if;
  for c in select id from public.clases where activa loop
    perform public.generar_sesiones_clase(c.id, p_inicio);
  end loop;
end;
$$;

----------------------------------------------------------------------------
-- T10: Ludosport+ y federado por periodo, con auditoría (R8).
----------------------------------------------------------------------------
create function public.establecer_alumno_periodo(
  p_alumno uuid, p_periodo uuid, p_ludosport_plus boolean, p_federado boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.perfiles;
  antes public.alumno_periodo;
begin
  select * into a from public.perfiles where id = p_alumno and rol = 'alumno';
  if not found then raise exception 'El alumno no existe' using errcode = '22023'; end if;
  perform public.exigir_gestion(a.academia_id);
  if not exists (select 1 from public.periodos where id = p_periodo) then
    raise exception 'El periodo no existe' using errcode = '22023';
  end if;
  select * into antes from public.alumno_periodo where alumno_id = p_alumno and periodo_id = p_periodo;
  insert into public.alumno_periodo (alumno_id, periodo_id, ludosport_plus, federado, actualizado_por, actualizado_en)
  values (p_alumno, p_periodo, p_ludosport_plus, p_federado, (select auth.uid()), now())
  on conflict (alumno_id, periodo_id) do update
    set ludosport_plus = excluded.ludosport_plus, federado = excluded.federado,
        actualizado_por = excluded.actualizado_por, actualizado_en = excluded.actualizado_en;
  insert into public.auditoria (tabla, registro, antes, despues, usuario)
  values ('alumno_periodo', p_alumno::text || '/' || p_periodo::text, to_jsonb(antes),
          jsonb_build_object('ludosport_plus', p_ludosport_plus, 'federado', p_federado), (select auth.uid()));
end;
$$;

----------------------------------------------------------------------------
-- T11: cambio de academia de un alumno (solo Rector, R10). El historial queda en la de origen.
----------------------------------------------------------------------------
create function public.cambiar_academia_alumno(p_alumno uuid, p_academia uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.perfiles;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  if public.rol_actual() is distinct from 'rector' then
    raise exception 'Solo el Rector puede cambiar a un alumno de academia' using errcode = '42501';
  end if;
  select * into a from public.perfiles where id = p_alumno and rol = 'alumno' and estado = 'activo' for update;
  if not found then raise exception 'El alumno no existe o no está activo' using errcode = '22023'; end if;
  if not exists (select 1 from public.academias where id = p_academia and activa) then
    raise exception 'La academia no existe o está desactivada' using errcode = '22023';
  end if;
  if a.academia_id = p_academia then
    raise exception 'El alumno ya está en esa academia' using errcode = '22023';
  end if;
  delete from public.matriculas where alumno_id = p_alumno and hasta is null and desde >= v_hoy;
  update public.matriculas set hasta = v_hoy where alumno_id = p_alumno and hasta is null;
  update public.perfiles set academia_id = p_academia, actualizado_en = now() where id = p_alumno;
  insert into public.auditoria (tabla, registro, antes, despues, usuario)
  values ('perfiles', p_alumno::text, jsonb_build_object('academia_id', a.academia_id),
          jsonb_build_object('academia_id', p_academia), (select auth.uid()));
end;
$$;

----------------------------------------------------------------------------
-- T12: alumnos de una sesión, solo nombre (RN16). Para el titular, el sustituto, el Dean y el Rector.
----------------------------------------------------------------------------
create function public.alumnos_de_sesion(p_sesion uuid)
returns table (alumno_id uuid, nombre text)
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
begin
  select * into s from public.sesiones where id = p_sesion;
  if not found then raise exception 'La sesión no existe' using errcode = '22023'; end if;
  select * into c from public.clases where id = s.clase_id;
  if not (
    v_rol = 'rector'
    or (v_rol = 'dean' and public.academia_actual() = c.academia_id)
    or (v_rol = 'profesor' and (c.profesor_id = v_yo or s.sustituto_id = v_yo))
  ) then
    raise exception 'No tienes permiso sobre esta sesión' using errcode = '42501';
  end if;
  return query
    select p.id, p.nombre
      from public.matriculas m
      join public.perfiles p on p.id = m.alumno_id
     where m.clase_id = c.id
       and p.estado = 'activo'
       and date_trunc('week', s.fecha) >= date_trunc('week', m.desde)
       and (m.hasta is null or date_trunc('week', s.fecha) < date_trunc('week', m.hasta))
     order by p.nombre;
end;
$$;

revoke all on function public.exigir_gestion(uuid) from public, anon, authenticated;
revoke all on function public.generar_sesiones_clase(uuid, date) from public, anon, authenticated;
revoke all on function public.cancelar_sesion(uuid, boolean) from public, anon;
revoke all on function public.crear_sesion_extra(uuid, date, time) from public, anon;
revoke all on function public.asignar_sustituto(uuid, uuid) from public, anon;
revoke all on function public.anadir_festivo(uuid, date, text) from public, anon;
revoke all on function public.quitar_festivo(uuid) from public, anon;
revoke all on function public.matricular(uuid, uuid, date) from public, anon;
revoke all on function public.desmatricular(uuid, uuid, date) from public, anon;
revoke all on function public.baja_alumno(uuid) from public, anon;
revoke all on function public.crear_periodo(text, date, date) from public, anon;
revoke all on function public.editar_periodo(uuid, text, date, date) from public, anon;
revoke all on function public.establecer_alumno_periodo(uuid, uuid, boolean, boolean) from public, anon;
revoke all on function public.cambiar_academia_alumno(uuid, uuid) from public, anon;
revoke all on function public.alumnos_de_sesion(uuid) from public, anon;
grant execute on function public.cancelar_sesion(uuid, boolean) to authenticated;
grant execute on function public.crear_sesion_extra(uuid, date, time) to authenticated;
grant execute on function public.asignar_sustituto(uuid, uuid) to authenticated;
grant execute on function public.anadir_festivo(uuid, date, text) to authenticated;
grant execute on function public.quitar_festivo(uuid) to authenticated;
grant execute on function public.matricular(uuid, uuid, date) to authenticated;
grant execute on function public.desmatricular(uuid, uuid, date) to authenticated;
grant execute on function public.baja_alumno(uuid) to authenticated;
grant execute on function public.crear_periodo(text, date, date) to authenticated;
grant execute on function public.editar_periodo(uuid, text, date, date) to authenticated;
grant execute on function public.establecer_alumno_periodo(uuid, uuid, boolean, boolean) to authenticated;
grant execute on function public.cambiar_academia_alumno(uuid, uuid) to authenticated;
grant execute on function public.alumnos_de_sesion(uuid) to authenticated;
