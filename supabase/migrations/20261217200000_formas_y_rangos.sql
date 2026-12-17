-- Spec 009, T2: formas, armas y rangos. Tablas sin escritura directa: todo va por RPC (T3).

create type public.forma_codigo as enum (
  'F1', 'F2', 'Ypsilon',
  'F3L', 'F4L', 'F5L',
  'F3S', 'F4S', 'F5S',
  'F3D', 'F4D', 'F5D'
);
create type public.rango_alumno as enum ('novizzio', 'iniziato', 'academico', 'cavaliere');
create type public.estado_ascenso as enum ('pendiente', 'aprobada', 'rechazada', 'cancelada');

-- R12: cada clase es de una forma. Nullable solo para las clases que ya existían.
alter table public.clases add column forma public.forma_codigo;

-- Sin filas = F1 y Novizzio (R1): los alumnos actuales no hay que migrarlos.
create table public.alumno_formas (
  alumno_id uuid not null references public.perfiles (id),
  forma public.forma_codigo not null,
  desde timestamptz not null default now(),
  primary key (alumno_id, forma)
);

create table public.alumno_rangos (
  alumno_id uuid primary key references public.perfiles (id),
  rango public.rango_alumno not null,
  actualizado_en timestamptz not null default now()
);

create table public.propuestas_ascenso (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles (id),
  tipo text not null check (tipo in ('forma', 'rango')),
  forma public.forma_codigo,
  rango public.rango_alumno,
  propuesto_por uuid not null references public.perfiles (id),
  estado public.estado_ascenso not null default 'pendiente',
  motivo text,
  antes jsonb,
  despues jsonb,
  creada_en timestamptz not null default now(),
  resuelta_por uuid references public.perfiles (id),
  resuelta_en timestamptz,
  constraint propuestas_destino check (
    (tipo = 'forma' and forma is not null and rango is null)
    or (tipo = 'rango' and rango is not null and forma is null)
  )
);
-- R10: no hay dos pendientes de lo mismo.
create unique index propuestas_pendiente_forma
  on public.propuestas_ascenso (alumno_id, forma) where estado = 'pendiente' and tipo = 'forma';
create unique index propuestas_pendiente_rango
  on public.propuestas_ascenso (alumno_id) where estado = 'pendiente' and tipo = 'rango';
create index propuestas_proponente_idx on public.propuestas_ascenso (propuesto_por);

-- RLS: el alumno lee lo suyo; el resto se consulta por RPC (el profesor nunca lee perfiles).
alter table public.alumno_formas enable row level security;
alter table public.alumno_rangos enable row level security;
alter table public.propuestas_ascenso enable row level security;
create policy alumno_formas_propias on public.alumno_formas
  for select to authenticated using (alumno_id = (select auth.uid()));
create policy alumno_rangos_propios on public.alumno_rangos
  for select to authenticated using (alumno_id = (select auth.uid()));

----------------------------------------------------------------------------
-- Reglas de transición (R2 a R5), repetidas en src/domain/formas.ts.
----------------------------------------------------------------------------
create function public.forma_previa(p public.forma_codigo)
returns public.forma_codigo
language sql
immutable
set search_path = ''
as $$
  select (case p
    when 'F2' then 'F1' when 'Ypsilon' then 'F2' when 'F3L' then 'Ypsilon'
    when 'F4L' then 'F3L' when 'F5L' then 'F4L'
    when 'F4S' then 'F3S' when 'F5S' then 'F4S'
    when 'F4D' then 'F3D' when 'F5D' then 'F4D'
  end)::public.forma_codigo;
$$;

create function public.arma_de(p public.forma_codigo)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p::text ~ '^F[345][LSD]$' then right(p::text, 1) end;
$$;

-- Formas resultantes de aprobar `p_destino`, o error ASCENSO_INVALIDO.
create function public.transicion_forma(p_formas public.forma_codigo[], p_destino public.forma_codigo)
returns public.forma_codigo[]
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_formas public.forma_codigo[] := case when coalesce(cardinality(p_formas), 0) = 0
    then array['F1']::public.forma_codigo[] else p_formas end;
  v_previa public.forma_codigo := public.forma_previa(p_destino);
begin
  if p_destino = any (v_formas) then
    raise exception 'ASCENSO_INVALIDO' using errcode = '22023';
  end if;
  if v_previa is not null then
    if not (v_previa = any (v_formas)) then
      raise exception 'ASCENSO_INVALIDO' using errcode = '22023';
    end if;
    return (select array_agg(f order by f) from unnest(array_remove(v_formas, v_previa) || p_destino) f);
  end if;
  -- Armas nuevas: hace falta haber terminado Ypsilon (cursar alguna avanzada de sable largo).
  if p_destino in ('F3S', 'F3D')
     and v_formas && array['F3L', 'F4L', 'F5L']::public.forma_codigo[]
     and not exists (select 1 from unnest(v_formas) f where public.arma_de(f) = public.arma_de(p_destino)) then
    return (select array_agg(f order by f) from unnest(v_formas || p_destino) f);
  end if;
  raise exception 'ASCENSO_INVALIDO' using errcode = '22023';
end;
$$;

-- Un conjunto válido: una sola básica y nada más, o sable largo avanzado y como mucho una forma por arma.
create function public.conjunto_formas_valido(p_formas public.forma_codigo[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(cardinality(p_formas), 0) = 0 then false
    when (select count(*) from unnest(p_formas) f) <> (select count(distinct f) from unnest(p_formas) f) then false
    when p_formas && array['F1', 'F2', 'Ypsilon']::public.forma_codigo[] then
      cardinality(p_formas) = 1
    else
      (select count(*) from unnest(p_formas) f where public.arma_de(f) = 'L') = 1
      and (select count(*) from unnest(p_formas) f where public.arma_de(f) = 'S') <= 1
      and (select count(*) from unnest(p_formas) f where public.arma_de(f) = 'D') <= 1
  end;
$$;

create function public.formas_de(p_alumno uuid)
returns public.forma_codigo[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select array_agg(forma order by forma) from public.alumno_formas where alumno_id = p_alumno),
    array['F1']::public.forma_codigo[]);
$$;

create function public.rango_de(p_alumno uuid)
returns public.rango_alumno
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select rango from public.alumno_rangos where alumno_id = p_alumno), 'novizzio');
$$;

-- Internas: las usan las RPC, no el cliente.
revoke all on function public.forma_previa(public.forma_codigo) from public, anon, authenticated;
revoke all on function public.arma_de(public.forma_codigo) from public, anon, authenticated;
revoke all on function public.transicion_forma(public.forma_codigo[], public.forma_codigo) from public, anon, authenticated;
revoke all on function public.conjunto_formas_valido(public.forma_codigo[]) from public, anon, authenticated;
revoke all on function public.formas_de(uuid) from public, anon, authenticated;
revoke all on function public.rango_de(uuid) from public, anon, authenticated;

----------------------------------------------------------------------------
-- guardar_clase con forma obligatoria (R12, CA10).
----------------------------------------------------------------------------
drop function public.guardar_clase(uuid, uuid, text, integer, time, uuid);

create function public.guardar_clase(
  p_id uuid, p_academia uuid, p_nombre text, p_dia integer, p_hora time, p_profesor uuid, p_forma public.forma_codigo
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
  if p_forma is null then
    raise exception 'La forma de la clase es obligatoria' using errcode = '22023';
  end if;
  -- Toda clase tiene un profesor titular activo de su academia (R1).
  if not exists (
    select 1 from public.perfiles
    where id = p_profesor and rol = 'profesor' and estado = 'activo' and academia_id = v_academia
  ) then
    raise exception 'El profesor titular no es válido para esta academia' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.clases (academia_id, nombre, dia, hora, profesor_id, forma)
    values (v_academia, btrim(p_nombre), p_dia, p_hora, p_profesor, p_forma)
    returning id into v_id;
    perform public.generar_sesiones_clase(v_id, v_hoy);
  else
    v_id := p_id;
    update public.clases
       set nombre = btrim(p_nombre), dia = p_dia, hora = p_hora, profesor_id = p_profesor, forma = p_forma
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

revoke all on function public.guardar_clase(uuid, uuid, text, integer, time, uuid, public.forma_codigo) from public, anon;
grant execute on function public.guardar_clase(uuid, uuid, text, integer, time, uuid, public.forma_codigo) to authenticated;
