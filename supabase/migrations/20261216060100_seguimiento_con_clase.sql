-- Spec 004, T4 ajuste (con clase_id, necesario para contar solo las clases matriculadas, RN27): seguimiento de un alumno en un periodo. Lo ve él mismo, el Dean de su academia y el
-- Rector (CA1, CA3). Incluye las recuperaciones hechas en otras academias. Nunca el profesor (CA2).
drop function if exists public.seguimiento_alumno(uuid, uuid);
create function public.seguimiento_alumno(p_alumno uuid, p_periodo uuid)
returns table (
  sesion_id uuid, fecha date, hora text, clase_id uuid, clase text, tipo text, estado text, con_aviso boolean,
  concedido integer, concedido_por text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p public.periodos;
begin
  if not (
    (public.rol_actual() = 'alumno' and p_alumno = (select auth.uid()))
    or public.rol_actual() = 'rector'
    or (public.rol_actual() = 'dean' and public.academia_de_alumno(p_alumno) is not distinct from public.academia_actual())
  ) then
    raise exception 'No tienes permiso sobre este alumno' using errcode = '42501';
  end if;
  select * into p from public.periodos where id = p_periodo;
  if not found then raise exception 'El periodo no existe' using errcode = '22023'; end if;
  return query
    select a.sesion_id, s.fecha, to_char(s.hora, 'HH24:MI'), c.id, c.nombre, a.tipo::text, a.estado::text, a.con_aviso,
           coalesce(m.neto, 0)::integer,
           case when coalesce(m.neto, 0) > 0 then m.quien end
      from public.asistencias a
      join public.sesiones s on s.id = a.sesion_id
      join public.clases c on c.id = s.clase_id
      left join lateral (
        select sum(x.cantidad) as neto,
               (select pe.nombre from public.movimientos_saldo y join public.perfiles pe on pe.id = y.creado_por
                 where y.alumno_id = a.alumno_id and y.sesion_id = a.sesion_id and y.tipo = 'concedido' and y.cantidad > 0
                 order by y.creado_en desc limit 1) as quien
          from public.movimientos_saldo x
         where x.alumno_id = a.alumno_id and x.sesion_id = a.sesion_id and x.tipo = 'concedido'
      ) m on true
     where a.alumno_id = p_alumno and s.fecha between p.inicio and p.fin
     order by s.fecha, s.hora;
end;
$$;
revoke all on function public.seguimiento_alumno(uuid, uuid) from public, anon;
grant execute on function public.seguimiento_alumno(uuid, uuid) to authenticated;
