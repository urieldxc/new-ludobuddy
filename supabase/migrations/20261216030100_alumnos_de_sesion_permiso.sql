-- Corrección: con sustituto nulo la comprobación de permiso evaluaba a null y no rechazaba
-- al profesor de otra clase.
create or replace function public.alumnos_de_sesion(p_sesion uuid)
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
  v_permitido boolean;
begin
  select * into s from public.sesiones where id = p_sesion;
  if not found then raise exception 'La sesión no existe' using errcode = '22023'; end if;
  select * into c from public.clases where id = s.clase_id;
  v_permitido := coalesce(
    v_rol = 'rector'
    or (v_rol = 'dean' and public.academia_actual() = c.academia_id)
    or (v_rol = 'profesor' and (c.profesor_id is not distinct from v_yo or s.sustituto_id is not distinct from v_yo)),
    false
  );
  if not v_permitido then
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
