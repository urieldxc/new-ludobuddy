-- Spec 001, T1: perfiles, tutores y funciones de rol.
-- RLS queda activada y SIN políticas: nadie lee ni escribe hasta la T4.
-- `academias` es mínima aquí; la spec 002 la amplía.

create type public.rol_usuario as enum ('rector', 'dean', 'profesor', 'alumno');
create type public.estado_cuenta as enum ('pendiente', 'activo', 'rechazado', 'desactivado');

create table public.academias (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(btrim(nombre)) > 0),
  creada_en timestamptz not null default now()
);

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol public.rol_usuario not null,
  estado public.estado_cuenta not null default 'pendiente',
  academia_id uuid references public.academias (id),
  nombre text not null check (length(btrim(nombre)) > 0),
  correo text not null,
  telefono text not null,
  nacimiento date not null,
  motivo_rechazo text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  -- El Rector no pertenece a ninguna academia; el resto sí (RN7).
  constraint perfiles_academia_segun_rol check (
    (rol = 'rector' and academia_id is null) or (rol <> 'rector' and academia_id is not null)
  )
);

create index perfiles_academia_idx on public.perfiles (academia_id);
create index perfiles_estado_idx on public.perfiles (estado);

-- Un único Dean activo o pendiente por academia (RN7). Rechazados y desactivados no cuentan.
create unique index perfiles_un_dean_por_academia
  on public.perfiles (academia_id)
  where rol = 'dean' and estado in ('pendiente', 'activo');

-- Tutor de un alumno menor: no tiene cuenta (R3). Sin consentimiento no hay registro (CA4).
create table public.tutores (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null unique references public.perfiles (id) on delete cascade,
  nombre text not null check (length(btrim(nombre)) > 0),
  contacto text not null check (length(btrim(contacto)) > 0),
  consentimiento boolean not null check (consentimiento),
  verificado_por uuid references public.perfiles (id),
  verificado_en timestamptz,
  creado_en timestamptz not null default now()
);

alter table public.academias enable row level security;
alter table public.perfiles enable row level security;
alter table public.tutores enable row level security;

-- Rol y academia de quien hace la petición. Solo cuentan las cuentas activas:
-- una cuenta pendiente, rechazada o desactivada devuelve null y no obtiene permisos.
create function public.rol_actual()
returns public.rol_usuario
language sql
stable
security definer
set search_path = ''
as $$
  select rol from public.perfiles where id = (select auth.uid()) and estado = 'activo';
$$;

create function public.academia_actual()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select academia_id from public.perfiles where id = (select auth.uid()) and estado = 'activo';
$$;

revoke all on function public.rol_actual() from public, anon;
revoke all on function public.academia_actual() from public, anon;
grant execute on function public.rol_actual() to authenticated;
grant execute on function public.academia_actual() to authenticated;
