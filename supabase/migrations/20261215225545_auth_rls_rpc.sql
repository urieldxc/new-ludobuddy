-- Spec 001, T3-T6: alta de perfil al registrarse, RLS y RPC de aprobación.

----------------------------------------------------------------------------
-- T3: al registrarse en Auth se crea el perfil "pendiente" (nunca Rector).
-- Los datos llegan en raw_user_meta_data desde el formulario de registro.
----------------------------------------------------------------------------
create function public.crear_perfil_al_registrarse()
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

  if not exists (select 1 from public.academias where id = v_academia) then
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

  -- Alumno menor de 18: el tutor y su consentimiento son obligatorios (CA4, R3, R6).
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

create trigger crear_perfil_al_registrarse
  after insert on auth.users
  for each row execute function public.crear_perfil_al_registrarse();

----------------------------------------------------------------------------
-- T4: RLS. El profesor no tiene política sobre perfiles ni tutores (solo su
-- propia fila). La vista de nombres para el profesor llega con las clases (spec 002/003).
-- Las escrituras de perfiles y tutores no tienen política: solo por RPC.
----------------------------------------------------------------------------
create policy academias_lectura_publica on public.academias
  for select to anon, authenticated using (true);
create policy academias_rector_inserta on public.academias
  for insert to authenticated with check (public.rol_actual() = 'rector');
create policy academias_rector_edita on public.academias
  for update to authenticated
  using (public.rol_actual() = 'rector') with check (public.rol_actual() = 'rector');

create policy perfiles_propio on public.perfiles
  for select to authenticated using (id = (select auth.uid()));
create policy perfiles_rector on public.perfiles
  for select to authenticated using (public.rol_actual() = 'rector');
create policy perfiles_dean on public.perfiles
  for select to authenticated
  using (
    public.rol_actual() = 'dean'
    and academia_id = public.academia_actual()
    and rol in ('profesor', 'alumno')
  );

create policy tutores_propio on public.tutores
  for select to authenticated using (alumno_id = (select auth.uid()));
create policy tutores_rector on public.tutores
  for select to authenticated using (public.rol_actual() = 'rector');
create policy tutores_dean on public.tutores
  for select to authenticated
  using (
    public.rol_actual() = 'dean'
    and exists (
      select 1 from public.perfiles p
      where p.id = alumno_id and p.academia_id = public.academia_actual()
    )
  );

grant select on public.academias to anon, authenticated;
grant insert, update on public.academias to authenticated;
grant select on public.perfiles, public.tutores to authenticated;

----------------------------------------------------------------------------
-- T5 y T6: RPC de aprobación, rechazo, desactivación y reactivación.
-- Jerarquía (RN8): Rector gestiona Deans; Dean gestiona profesores y alumnos
-- de su academia. Nadie se gestiona a sí mismo.
----------------------------------------------------------------------------
create function public.puede_gestionar(p_objetivo uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles o
    where o.id = p_objetivo
      and o.id <> (select auth.uid())
      and (
        (public.rol_actual() = 'rector' and o.rol = 'dean')
        or (public.rol_actual() = 'dean' and o.rol in ('profesor', 'alumno')
            and o.academia_id = public.academia_actual())
      )
  );
$$;

create function public.cambiar_estado_cuenta(
  p_id uuid, p_desde public.estado_cuenta[], p_hacia public.estado_cuenta, p_motivo text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actual public.estado_cuenta;
begin
  if not public.puede_gestionar(p_id) then
    raise exception 'No tienes permiso sobre esta cuenta' using errcode = '42501';
  end if;
  select estado into v_actual from public.perfiles where id = p_id for update;
  if not (v_actual = any (p_desde)) then
    raise exception 'La cuenta no está en un estado válido para esta acción' using errcode = '22023';
  end if;

  update public.perfiles
     set estado = p_hacia,
         motivo_rechazo = case when p_hacia = 'rechazado' then nullif(btrim(p_motivo), '') else null end,
         actualizado_en = now()
   where id = p_id;

  -- Una cuenta desactivada no puede iniciar sesión (R4); el historial se conserva.
  update auth.users
     set banned_until = case when p_hacia = 'desactivado' then 'infinity'::timestamptz else null end
   where id = p_id;
end;
$$;

create function public.aprobar_cuenta(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.puede_gestionar(p_id) then
    raise exception 'No tienes permiso sobre esta cuenta' using errcode = '42501';
  end if;
  -- El Dean verifica el consentimiento del tutor al aprobar a un menor (R6).
  update public.tutores
     set verificado_por = (select auth.uid()), verificado_en = now()
   where alumno_id = p_id;
  perform public.cambiar_estado_cuenta(p_id, array['pendiente']::public.estado_cuenta[], 'activo');
end;
$$;

create function public.rechazar_cuenta(p_id uuid, p_motivo text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  select public.cambiar_estado_cuenta(
    p_id, array['pendiente']::public.estado_cuenta[], 'rechazado', p_motivo);
$$;

create function public.desactivar_cuenta(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  select public.cambiar_estado_cuenta(
    p_id, array['activo']::public.estado_cuenta[], 'desactivado');
$$;

create function public.reactivar_cuenta(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  select public.cambiar_estado_cuenta(
    p_id, array['desactivado']::public.estado_cuenta[], 'activo');
$$;

-- R2: quien fue rechazado puede volver a solicitar con el mismo correo.
create function public.volver_a_solicitar()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.perfiles
     set estado = 'pendiente', motivo_rechazo = null, actualizado_en = now()
   where id = (select auth.uid()) and estado = 'rechazado';
$$;

-- Solo las RPC públicas se exponen; las auxiliares quedan cerradas.
revoke all on function public.crear_perfil_al_registrarse() from public, anon, authenticated;
revoke all on function public.puede_gestionar(uuid) from public, anon, authenticated;
revoke all on function public.cambiar_estado_cuenta(uuid, public.estado_cuenta[], public.estado_cuenta, text)
  from public, anon, authenticated;
revoke all on function public.aprobar_cuenta(uuid) from public, anon;
revoke all on function public.rechazar_cuenta(uuid, text) from public, anon;
revoke all on function public.desactivar_cuenta(uuid) from public, anon;
revoke all on function public.reactivar_cuenta(uuid) from public, anon;
revoke all on function public.volver_a_solicitar() from public, anon;
grant execute on function public.aprobar_cuenta(uuid) to authenticated;
grant execute on function public.rechazar_cuenta(uuid, text) to authenticated;
grant execute on function public.desactivar_cuenta(uuid) to authenticated;
grant execute on function public.reactivar_cuenta(uuid) to authenticated;
grant execute on function public.volver_a_solicitar() to authenticated;
