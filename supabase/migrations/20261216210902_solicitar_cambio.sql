-- Spec 008, T3: pedir y cancelar un cambio de datos personales.

create function public.solicitar_cambio(p_nombre text, p_telefono text, p_nacimiento date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.perfiles;
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_telefono text := btrim(coalesce(p_telefono, ''));
  v_antes jsonb;
  v_id uuid;
begin
  select * into p from public.perfiles
   where id = (select auth.uid()) and estado = 'activo' for update;
  if not found then
    raise exception 'Tu cuenta no puede pedir cambios' using errcode = '42501';
  end if;

  -- Mismas reglas que src/domain/cambiosDatos.ts. Las altas por CSV no traen teléfono.
  if v_nombre = ''
     or (v_telefono = '' and btrim(p.telefono) <> '')
     or p_nacimiento is null
     or p_nacimiento > (now() at time zone 'Europe/Madrid')::date then
    raise exception 'CAMBIO_INVALIDO' using errcode = '22023';
  end if;
  if v_nombre = btrim(p.nombre) and v_telefono = btrim(p.telefono) and p_nacimiento = p.nacimiento then
    raise exception 'CAMBIO_SIN_DIFERENCIAS' using errcode = '22023';
  end if;
  -- El perfil está bloqueado: no puede colarse otra pendiente entre medias (R3).
  if exists (select 1 from public.solicitudes_cambio s where s.perfil_id = p.id and s.estado = 'pendiente') then
    raise exception 'CAMBIO_PENDIENTE' using errcode = '23505';
  end if;

  -- El Rector no tiene a nadie por encima: se aplica al momento y queda registrado (CA8).
  if p.rol = 'rector' then
    v_antes := jsonb_build_object('nombre', p.nombre, 'telefono', p.telefono, 'nacimiento', p.nacimiento);
    update public.perfiles
       set nombre = v_nombre, telefono = v_telefono, nacimiento = p_nacimiento, actualizado_en = now()
     where id = p.id;
    insert into public.solicitudes_cambio
      (perfil_id, estado, nombre, telefono, nacimiento, antes, resuelta_por, resuelta_en)
    values (p.id, 'aprobada', v_nombre, v_telefono, p_nacimiento, v_antes, p.id, now())
    returning id into v_id;
    insert into public.auditoria (tabla, registro, antes, despues, usuario)
    values ('perfiles', p.id::text, v_antes,
      jsonb_build_object('nombre', v_nombre, 'telefono', v_telefono, 'nacimiento', p_nacimiento), p.id);
    return v_id;
  end if;

  insert into public.solicitudes_cambio (perfil_id, nombre, telefono, nacimiento)
  values (p.id, v_nombre, v_telefono, p_nacimiento)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.cancelar_cambio()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.solicitudes_cambio
     set estado = 'cancelada', resuelta_por = (select auth.uid()), resuelta_en = now()
   where perfil_id = (select auth.uid()) and estado = 'pendiente'
     and public.rol_actual() is not null;
  if not found then
    raise exception 'No tienes ninguna solicitud pendiente' using errcode = '22023';
  end if;
end;
$$;

revoke all on function public.solicitar_cambio(text, text, date) from public, anon;
revoke all on function public.cancelar_cambio() from public, anon;
grant execute on function public.solicitar_cambio(text, text, date) to authenticated;
grant execute on function public.cancelar_cambio() to authenticated;
