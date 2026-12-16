-- Spec 007, T6: apuntarse a una recuperación (de cualquier academia) y ver las sesiones disponibles.

-- Saldo de un alumno en un periodo (R3, R5, R8): suma generados, concedidos, devueltos y ajustes; resta usados y perdidos.
create function public.saldo_de(p_alumno uuid, p_periodo uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(case when tipo in ('usado', 'perdido') then -cantidad else cantidad end), 0)::integer
    from public.movimientos_saldo
   where alumno_id = p_alumno and periodo_id = p_periodo;
$$;
revoke all on function public.saldo_de(uuid, uuid) from public, anon, authenticated;

-- Recuperaciones apuntadas del alumno cuya lista aún no se ha guardado.
create function public.apuntadas_pendientes(p_alumno uuid, p_periodo uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
    from public.inscripciones_recuperacion i
    join public.sesiones s on s.id = i.sesion_id
   where i.alumno_id = p_alumno
     and public.periodo_de_fecha(s.fecha) = p_periodo
     and not exists (select 1 from public.asistencias a where a.sesion_id = i.sesion_id and a.alumno_id = i.alumno_id);
$$;
revoke all on function public.apuntadas_pendientes(uuid, uuid) from public, anon, authenticated;

create function public.apuntarse_recuperacion(p_sesion uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  s public.sesiones;
  v_periodo uuid;
begin
  if public.rol_actual() is distinct from 'alumno' then
    raise exception 'Solo los alumnos pueden apuntarse a una recuperación' using errcode = '42501';
  end if;
  select * into s from public.sesiones where id = p_sesion;
  if not found or s.estado <> 'activa' then
    raise exception 'La sesión no existe o está cancelada' using errcode = '22023';
  end if;
  if exists (select 1 from public.matriculados_de_sesion(p_sesion) where alumno_id = v_yo) then
    raise exception 'ES_SU_CLASE: esta sesión es de una clase en la que ya estás matriculado' using errcode = '22023';
  end if;
  if exists (select 1 from public.inscripciones_recuperacion where alumno_id = v_yo and sesion_id = p_sesion) then
    raise exception 'YA_APUNTADO: ya estás apuntado a esta sesión' using errcode = '23505';
  end if;
  if now() > s.inicio - interval '2 hours' then
    raise exception 'APUNTARSE_TARDE: solo puedes apuntarte hasta 2 horas antes' using errcode = '22023';
  end if;
  v_periodo := public.periodo_de_fecha(s.fecha);
  if v_periodo is null then
    raise exception 'La sesión no pertenece a ningún periodo' using errcode = '22023';
  end if;
  if public.saldo_de(v_yo, v_periodo) - public.apuntadas_pendientes(v_yo, v_periodo) <= 0 then
    raise exception 'SIN_SALDO: no tienes recuperables disponibles' using errcode = '22023';
  end if;
  insert into public.inscripciones_recuperacion (alumno_id, sesion_id) values (v_yo, p_sesion);
end;
$$;

create function public.desapuntarse_recuperacion(p_sesion uuid)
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
    raise exception 'Solo los alumnos pueden desapuntarse' using errcode = '42501';
  end if;
  select * into s from public.sesiones where id = p_sesion;
  if not found then raise exception 'La sesión no existe' using errcode = '22023'; end if;
  if now() > s.inicio - interval '2 hours' then
    raise exception 'APUNTARSE_TARDE: solo puedes cambiarlo hasta 2 horas antes' using errcode = '22023';
  end if;
  delete from public.inscripciones_recuperacion where alumno_id = v_yo and sesion_id = p_sesion;
end;
$$;

-- Sesiones futuras de cualquier academia activa a las que el alumno puede apuntarse (R6, R9).
-- Solo datos de la sesión: nunca de otras personas.
create function public.sesiones_recuperables()
returns table (sesion_id uuid, fecha date, hora text, clase text, academia text, ciudad text, apuntada boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  if public.rol_actual() is distinct from 'alumno' then
    raise exception 'Solo los alumnos pueden ver las recuperaciones' using errcode = '42501';
  end if;
  return query
    select s.id, s.fecha, to_char(s.hora, 'HH24:MI'), c.nombre, a.nombre, a.ciudad,
           exists (select 1 from public.inscripciones_recuperacion i where i.sesion_id = s.id and i.alumno_id = v_yo)
      from public.sesiones s
      join public.clases c on c.id = s.clase_id
      join public.academias a on a.id = c.academia_id
     where s.estado = 'activa'
       and s.inicio > now()
       and s.inicio < now() + interval '60 days'
       and a.activa
       and not exists (select 1 from public.matriculados_de_sesion(s.id) m where m.alumno_id = v_yo)
     order by s.inicio, c.nombre
     limit 200;
end;
$$;

revoke all on function public.apuntarse_recuperacion(uuid) from public, anon;
revoke all on function public.desapuntarse_recuperacion(uuid) from public, anon;
revoke all on function public.sesiones_recuperables() from public, anon;
grant execute on function public.apuntarse_recuperacion(uuid) to authenticated;
grant execute on function public.desapuntarse_recuperacion(uuid) to authenticated;
grant execute on function public.sesiones_recuperables() to authenticated;
