-- Spec 008, T2: solicitudes de cambio de datos personales.
-- Solo lectura para la app: pedir, cancelar, aprobar y rechazar irán por RPC (T3, T4).

create type public.estado_solicitud as enum ('pendiente', 'aprobada', 'rechazada', 'cancelada');

create table public.solicitudes_cambio (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  estado public.estado_solicitud not null default 'pendiente',
  -- Valores propuestos, siempre los tres (R1).
  nombre text not null check (length(btrim(nombre)) > 0),
  telefono text not null,
  nacimiento date not null,
  -- Valores que había al resolverla (R7).
  antes jsonb,
  motivo text,
  creada_en timestamptz not null default now(),
  resuelta_por uuid references public.perfiles (id),
  resuelta_en timestamptz,
  constraint solicitudes_cambio_resuelta check ((estado = 'pendiente') = (resuelta_en is null))
);

create index solicitudes_cambio_perfil_idx on public.solicitudes_cambio (perfil_id, creada_en desc);
-- Una sola pendiente por persona (R3, CA6).
create unique index solicitudes_cambio_una_pendiente
  on public.solicitudes_cambio (perfil_id) where estado = 'pendiente';

alter table public.solicitudes_cambio enable row level security;

create policy solicitudes_cambio_propias on public.solicitudes_cambio
  for select to authenticated using (perfil_id = (select auth.uid()));
create policy solicitudes_cambio_rector on public.solicitudes_cambio
  for select to authenticated using (public.rol_actual() = 'rector');
-- El Dean ve las de alumnos y profesores de la academia actual de la persona (CA4).
create policy solicitudes_cambio_dean on public.solicitudes_cambio
  for select to authenticated
  using (
    public.rol_actual() = 'dean'
    and exists (
      select 1 from public.perfiles p
      where p.id = perfil_id
        and p.academia_id = public.academia_actual()
        and p.rol in ('profesor', 'alumno')
    )
  );

revoke all on public.solicitudes_cambio from anon, authenticated;
grant select on public.solicitudes_cambio to authenticated;
