-- Spec 008, T4: aprobar y rechazar cambios de datos.

-- No sirve puede_gestionar: aquí el Rector resuelve a cualquiera, no solo a los Deans.
create function public.puede_resolver_cambio(p_objetivo uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles o
    where o.id = p_objetivo
      and o.id <> (select auth.uid()) -- R6
      and (
        public.rol_actual() = 'rector'
        or (public.rol_actual() = 'dean' and o.rol in ('profesor', 'alumno')
            and o.academia_id = public.academia_actual())
      )
  );
$$;

create function public.aprobar_cambio(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.solicitudes_cambio;
  p public.perfiles;
  v_antes jsonb;
  v_mayoria date := ((now() at time zone 'Europe/Madrid')::date - interval '18 years')::date;
begin
  select * into s from public.solicitudes_cambio where id = p_id for update;
  -- Mismo error si no existe o no es tuya, para no revelar solicitudes ajenas.
  if not found or not public.puede_resolver_cambio(s.perfil_id) then
    raise exception 'No tienes permiso sobre esta solicitud' using errcode = '42501';
  end if;
  if s.estado <> 'pendiente' then
    raise exception 'CAMBIO_RESUELTO' using errcode = '22023';
  end if;

  select * into p from public.perfiles where id = s.perfil_id for update;
  if p.estado <> 'activo' then
    raise exception 'CUENTA_NO_ACTIVA' using errcode = '22023';
  end if;
  -- R9: un alumno sin tutor no puede pasar a ser menor.
  if p.rol = 'alumno'
     and s.nacimiento > v_mayoria
     and p.nacimiento <= v_mayoria
     and not exists (select 1 from public.tutores t where t.alumno_id = p.id) then
    raise exception 'MENOR_SIN_TUTOR' using errcode = '22023';
  end if;

  v_antes := jsonb_build_object('nombre', p.nombre, 'telefono', p.telefono, 'nacimiento', p.nacimiento);
  update public.perfiles
     set nombre = s.nombre, telefono = s.telefono, nacimiento = s.nacimiento, actualizado_en = now()
   where id = p.id;
  update public.solicitudes_cambio
     set estado = 'aprobada', antes = v_antes, resuelta_por = (select auth.uid()), resuelta_en = now()
   where id = s.id;
  insert into public.auditoria (tabla, registro, antes, despues, usuario)
  values ('perfiles', p.id::text, v_antes,
    jsonb_build_object('nombre', s.nombre, 'telefono', s.telefono, 'nacimiento', s.nacimiento),
    (select auth.uid()));
end;
$$;

create function public.rechazar_cambio(p_id uuid, p_motivo text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.solicitudes_cambio;
begin
  select * into s from public.solicitudes_cambio where id = p_id for update;
  if not found or not public.puede_resolver_cambio(s.perfil_id) then
    raise exception 'No tienes permiso sobre esta solicitud' using errcode = '42501';
  end if;
  if s.estado <> 'pendiente' then
    raise exception 'CAMBIO_RESUELTO' using errcode = '22023';
  end if;

  update public.solicitudes_cambio
     set estado = 'rechazada',
         motivo = nullif(btrim(p_motivo), ''),
         antes = (select jsonb_build_object('nombre', p.nombre, 'telefono', p.telefono, 'nacimiento', p.nacimiento)
                    from public.perfiles p where p.id = s.perfil_id),
         resuelta_por = (select auth.uid()),
         resuelta_en = now()
   where id = s.id;
end;
$$;

revoke all on function public.puede_resolver_cambio(uuid) from public, anon, authenticated;
revoke all on function public.aprobar_cambio(uuid) from public, anon;
revoke all on function public.rechazar_cambio(uuid, text) from public, anon;
grant execute on function public.aprobar_cambio(uuid) to authenticated;
grant execute on function public.rechazar_cambio(uuid, text) to authenticated;
