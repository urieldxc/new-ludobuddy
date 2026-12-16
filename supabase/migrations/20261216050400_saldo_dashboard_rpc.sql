-- Spec 007, T9 y T10: saldo por periodo y datos del dashboard.

-- Saldo de un alumno en un periodo (por defecto el vigente). Cada periodo empieza en 0: los
-- recuperables sin usar caducan al cerrarlo y su histórico se conserva (R5, CA8).
create function public.saldo_alumno(p_alumno uuid, p_periodo uuid default null)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_periodo uuid := coalesce(p_periodo, public.periodo_de_fecha((now() at time zone 'Europe/Madrid')::date));
begin
  if not (
    (public.rol_actual() = 'alumno' and p_alumno = (select auth.uid()))
    or public.rol_actual() = 'rector'
    or (public.rol_actual() = 'dean' and public.academia_de_alumno(p_alumno) is not distinct from public.academia_actual())
  ) then
    raise exception 'No tienes permiso sobre este alumno' using errcode = '42501';
  end if;
  if v_periodo is null then return 0; end if;
  return public.saldo_de(p_alumno, v_periodo);
end;
$$;

-- Asistencias de los alumnos de una academia en un periodo, también las recuperaciones hechas en otras
-- academias (R9, CA11). Solo Dean (su academia) y Rector (todas si p_academia es null). Nunca el profesor (CA6).
create function public.dashboard_asistencias(p_periodo uuid, p_academia uuid default null)
returns table (alumno_id uuid, fecha date, clase_id uuid, tipo text, estado text, con_aviso boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_academia uuid := case when public.rol_actual() = 'dean' then public.academia_actual() else p_academia end;
  p public.periodos;
begin
  if public.rol_actual() is null or public.rol_actual() not in ('dean', 'rector') then
    raise exception 'No tienes permiso para ver el dashboard' using errcode = '42501';
  end if;
  select * into p from public.periodos where id = p_periodo;
  if not found then raise exception 'El periodo no existe' using errcode = '22023'; end if;
  return query
    select a.alumno_id, s.fecha, s.clase_id, a.tipo::text, a.estado::text, a.con_aviso
      from public.asistencias a
      join public.sesiones s on s.id = a.sesion_id
      join public.perfiles pe on pe.id = a.alumno_id
     where s.fecha between p.inicio and p.fin
       and (v_academia is null or pe.academia_id = v_academia);
end;
$$;

revoke all on function public.saldo_alumno(uuid, uuid) from public, anon;
revoke all on function public.dashboard_asistencias(uuid, uuid) from public, anon;
grant execute on function public.saldo_alumno(uuid, uuid) to authenticated;
grant execute on function public.dashboard_asistencias(uuid, uuid) to authenticated;
