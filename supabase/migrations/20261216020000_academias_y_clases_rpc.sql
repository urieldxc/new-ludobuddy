-- Spec 002, T4 y T5: RPC de academias (Rector) y de clases (Dean y Rector), con generación de sesiones.

----------------------------------------------------------------------------
-- T4: academias. Solo el Rector, por RPC (se retiran las políticas de escritura directas).
----------------------------------------------------------------------------
drop policy academias_rector_inserta on public.academias;
drop policy academias_rector_edita on public.academias;
revoke insert, update on public.academias from authenticated;

-- Los visitantes y el resto de roles solo ven las academias activas (más la propia);
-- el Rector las ve todas.
drop policy academias_lectura_publica on public.academias;
create policy academias_anon on public.academias
  for select to anon using (activa);
create policy academias_autenticados on public.academias
  for select to authenticated
  using (
    activa
    or public.rol_actual() = 'rector'
    or id = public.academia_actual()
  );

create function public.crear_academia(p_nombre text, p_ciudad text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare v_id uuid;
begin
  if public.rol_actual() is distinct from 'rector' then
    raise exception 'Solo el Rector puede crear academias' using errcode = '42501';
  end if;
  if btrim(coalesce(p_nombre, '')) = '' or btrim(coalesce(p_ciudad, '')) = '' then
    raise exception 'El nombre y la ciudad son obligatorios' using errcode = '22023';
  end if;
  insert into public.academias (nombre, ciudad)
  values (btrim(p_nombre), btrim(p_ciudad))
  returning id into v_id;
  return v_id;
end;
$$;

create function public.editar_academia(p_id uuid, p_nombre text, p_ciudad text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.rol_actual() is distinct from 'rector' then
    raise exception 'Solo el Rector puede editar academias' using errcode = '42501';
  end if;
  if btrim(coalesce(p_nombre, '')) = '' or btrim(coalesce(p_ciudad, '')) = '' then
    raise exception 'El nombre y la ciudad son obligatorios' using errcode = '22023';
  end if;
  update public.academias set nombre = btrim(p_nombre), ciudad = btrim(p_ciudad) where id = p_id;
  if not found then
    raise exception 'La academia no existe' using errcode = '22023';
  end if;
end;
$$;

create function public.activar_academia(p_id uuid, p_activa boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.rol_actual() is distinct from 'rector' then
    raise exception 'Solo el Rector puede activar o desactivar academias' using errcode = '42501';
  end if;
  update public.academias set activa = p_activa where id = p_id;
  if not found then
    raise exception 'La academia no existe' using errcode = '22023';
  end if;
end;
$$;

-- El registro no admite academias desactivadas.
create or replace function public.crear_perfil_al_registrarse()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_rol public.rol_usuario;
  v_academia uuid;
  v_nacimiento date;
  v_menor boolean;
begin
  if (m ->> 'rol') is null or (m ->> 'rol') not in ('dean', 'profesor', 'alumno') then
    raise exception 'Rol no permitido en el registro' using errcode = '42501';
  end if;
  v_rol := (m ->> 'rol')::public.rol_usuario;

  begin
    v_academia := (m ->> 'academia_id')::uuid;
    v_nacimiento := (m ->> 'nacimiento')::date;
  exception when others then
    raise exception 'Datos de registro inválidos' using errcode = '22023';
  end;

  if not exists (select 1 from public.academias where id = v_academia and activa) then
    raise exception 'La academia no existe' using errcode = '22023';
  end if;
  if v_nacimiento is null or v_nacimiento > (now() at time zone 'Europe/Madrid')::date then
    raise exception 'Fecha de nacimiento inválida' using errcode = '22023';
  end if;

  insert into public.perfiles (id, rol, estado, academia_id, nombre, correo, telefono, nacimiento)
  values (
    new.id, v_rol, 'pendiente', v_academia,
    btrim(coalesce(m ->> 'nombre', '')), new.email,
    btrim(coalesce(m ->> 'telefono', '')), v_nacimiento
  );

  v_menor := v_rol = 'alumno'
    and age((now() at time zone 'Europe/Madrid')::date, v_nacimiento) < interval '18 years';
  if v_menor then
    insert into public.tutores (alumno_id, nombre, contacto, consentimiento)
    values (
      new.id,
      btrim(coalesce(m ->> 'tutor_nombre', '')),
      btrim(coalesce(m ->> 'tutor_contacto', '')),
      coalesce((m ->> 'tutor_consentimiento')::boolean, false)
    );
  end if;

  return new;
end;
$$;

----------------------------------------------------------------------------
-- T5: generación de sesiones y guardado de clases.
-- Mismas reglas que src/domain/sesiones.ts: sin agosto, festivos cancelados, hora de Madrid.
----------------------------------------------------------------------------
create function public.generar_sesiones_clase(p_clase uuid, p_desde date)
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

  insert into public.sesiones (clase_id, fecha, hora, inicio, estado)
  select
    c.id, d::date, c.hora, ((d::date + c.hora) at time zone 'Europe/Madrid'),
    case when exists (
      select 1 from public.festivos f where f.academia_id = c.academia_id and f.fecha = d::date
    ) then 'cancelada'::public.estado_sesion else 'activa'::public.estado_sesion end
  from public.periodos p,
       generate_series(greatest(p.inicio, p_desde)::timestamp, p.fin::timestamp, interval '1 day') d
  where p.fin >= p_desde
    and extract(isodow from d) = c.dia
    and extract(month from d) <> 8
  on conflict (clase_id, fecha, hora) do nothing;

  get diagnostics n = row_count;
  return n;
end;
$$;

create function public.guardar_clase(
  p_id uuid, p_academia uuid, p_nombre text, p_dia integer, p_hora time, p_profesor uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol public.rol_usuario := public.rol_actual();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_antes public.clases;
  v_academia uuid;
  v_id uuid;
begin
  if v_rol is null or v_rol not in ('rector', 'dean') then
    raise exception 'No tienes permiso para gestionar clases' using errcode = '42501';
  end if;

  if p_id is not null then
    select * into v_antes from public.clases where id = p_id for update;
    if not found then
      raise exception 'La clase no existe' using errcode = '22023';
    end if;
    v_academia := v_antes.academia_id;
  elsif v_rol = 'dean' then
    v_academia := public.academia_actual();
  else
    v_academia := p_academia;
  end if;

  -- El Dean solo gestiona su academia (CA4).
  if v_academia is null or (v_rol = 'dean' and v_academia is distinct from public.academia_actual()) then
    raise exception 'No tienes permiso sobre esta academia' using errcode = '42501';
  end if;
  if not exists (select 1 from public.academias where id = v_academia and activa) then
    raise exception 'La academia no existe o está desactivada' using errcode = '22023';
  end if;
  if btrim(coalesce(p_nombre, '')) = '' then
    raise exception 'El nombre de la clase es obligatorio' using errcode = '22023';
  end if;
  if p_dia is null or p_dia not between 1 and 7 or p_hora is null then
    raise exception 'El día y la hora son obligatorios' using errcode = '22023';
  end if;
  -- Toda clase tiene un profesor titular activo de su academia (R1).
  if not exists (
    select 1 from public.perfiles
    where id = p_profesor and rol = 'profesor' and estado = 'activo' and academia_id = v_academia
  ) then
    raise exception 'El profesor titular no es válido para esta academia' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.clases (academia_id, nombre, dia, hora, profesor_id)
    values (v_academia, btrim(p_nombre), p_dia, p_hora, p_profesor)
    returning id into v_id;
    perform public.generar_sesiones_clase(v_id, v_hoy);
  else
    v_id := p_id;
    update public.clases
       set nombre = btrim(p_nombre), dia = p_dia, hora = p_hora, profesor_id = p_profesor
     where id = v_id;
    -- Si cambia el horario se regeneran las sesiones futuras (R1, HU3). Las extra se conservan.
    -- Spec 003: al existir asistencias, aquí solo se borrarán las futuras sin asistencia.
    if v_antes.dia <> p_dia or v_antes.hora <> p_hora then
      delete from public.sesiones where clase_id = v_id and fecha > v_hoy and not es_extra;
      perform public.generar_sesiones_clase(v_id, v_hoy + 1);
    end if;
  end if;
  return v_id;
end;
$$;

revoke all on function public.crear_academia(text, text) from public, anon;
revoke all on function public.editar_academia(uuid, text, text) from public, anon;
revoke all on function public.activar_academia(uuid, boolean) from public, anon;
revoke all on function public.generar_sesiones_clase(uuid, date) from public, anon, authenticated;
revoke all on function public.guardar_clase(uuid, uuid, text, integer, time, uuid) from public, anon;
grant execute on function public.crear_academia(text, text) to authenticated;
grant execute on function public.editar_academia(uuid, text, text) to authenticated;
grant execute on function public.activar_academia(uuid, boolean) to authenticated;
grant execute on function public.guardar_clase(uuid, uuid, text, integer, time, uuid) to authenticated;
