-- Spec 006, T5 y T6: datos de los reportes. El profesor solo recibe nombre y asistencia (RN16, CA3);
-- los datos personales de los alumnos solo los reciben el Dean de su academia y el Rector.

-- Asistencia de una clase en un rango: alumnos, recuperaciones e invitados. Titular, sustituto
-- (solo de las sesiones que sustituye), Dean de la academia y Rector (HU2, CA2).
create function public.reporte_clase(p_clase uuid, p_desde date, p_hasta date)
returns table (fecha date, nombre text, tipo text, estado text, con_aviso boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_rol public.rol_usuario := public.rol_actual();
  v_yo uuid := (select auth.uid());
  c public.clases;
begin
  select * into c from public.clases where id = p_clase;
  if not found then raise exception 'La clase no existe' using errcode = '22023'; end if;
  if not (
    v_rol = 'rector'
    or (v_rol = 'dean' and public.academia_actual() = c.academia_id)
    or (v_rol = 'profesor' and (
          c.profesor_id = v_yo
          or exists (select 1 from public.sesiones s where s.clase_id = p_clase and s.sustituto_id = v_yo)))
  ) then
    raise exception 'No tienes permiso sobre esta clase' using errcode = '42501';
  end if;
  return query
    select s.fecha, pe.nombre, a.tipo::text, a.estado::text, a.con_aviso
      from public.sesiones s
      join public.asistencias a on a.sesion_id = s.id
      join public.perfiles pe on pe.id = a.alumno_id
     where s.clase_id = p_clase
       and (p_desde is null or s.fecha >= p_desde) and (p_hasta is null or s.fecha <= p_hasta)
       and (v_rol <> 'profesor' or c.profesor_id = v_yo or s.sustituto_id = v_yo)
    union all
    select s.fecha, i.nombre, 'invitado', case when ai.asistio then 'presente' else 'ausente' end, false
      from public.sesiones s
      join public.invitados i on i.sesion_id = s.id
      join public.asistencia_invitados ai on ai.invitado_id = i.id
     where s.clase_id = p_clase
       and (p_desde is null or s.fecha >= p_desde) and (p_hasta is null or s.fecha <= p_hasta)
       and (v_rol <> 'profesor' or c.profesor_id = v_yo or s.sustituto_id = v_yo)
    order by 1, 2;
end;
$$;

-- Listado de alumnos activos con sus datos personales y Ludosport+ y federado del periodo (R1, CA7).
create function public.listado_alumnos(p_academia uuid, p_periodo uuid)
returns table (
  alumno_id uuid, nombre text, correo text, telefono text, nacimiento date,
  tutor_nombre text, tutor_contacto text, ludosport_plus boolean, federado boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_academia uuid := case when public.rol_actual() = 'dean' then public.academia_actual() else p_academia end;
begin
  if public.rol_actual() is null or public.rol_actual() not in ('dean', 'rector') then
    raise exception 'No tienes permiso para listar alumnos' using errcode = '42501';
  end if;
  if not exists (select 1 from public.periodos where id = p_periodo) then
    raise exception 'El periodo no existe' using errcode = '22023';
  end if;
  return query
    select pe.id, pe.nombre, pe.correo, pe.telefono, pe.nacimiento, t.nombre, t.contacto,
           coalesce(ap.ludosport_plus, false), coalesce(ap.federado, false)
      from public.perfiles pe
      left join public.tutores t on t.alumno_id = pe.id
      left join public.alumno_periodo ap on ap.alumno_id = pe.id and ap.periodo_id = p_periodo
     where pe.rol = 'alumno' and pe.estado = 'activo'
       and (v_academia is null or pe.academia_id = v_academia)
     order by pe.nombre;
end;
$$;

revoke all on function public.reporte_clase(uuid, date, date) from public, anon;
revoke all on function public.listado_alumnos(uuid, uuid) from public, anon;
grant execute on function public.reporte_clase(uuid, date, date) to authenticated;
grant execute on function public.listado_alumnos(uuid, uuid) to authenticated;
