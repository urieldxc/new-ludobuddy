-- Spec 002, T3: estructura académica (academias ampliadas, periodos, clases, matrículas,
-- sesiones, festivos y Ludosport+/federado por periodo).
-- Todas las escrituras van por RPC (T4 a T11): aquí solo hay políticas de lectura.

----------------------------------------------------------------------------
-- Academias: ciudad (R12) y estado.
----------------------------------------------------------------------------
alter table public.academias
  add column ciudad text check (ciudad is null or length(btrim(ciudad)) > 0),
  add column activa boolean not null default true;

----------------------------------------------------------------------------
-- Periodos (RN26): sin solapes. Agosto libre lo aplica la generación de sesiones.
----------------------------------------------------------------------------
create table public.periodos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(btrim(nombre)) > 0),
  inicio date not null,
  fin date not null,
  creado_en timestamptz not null default now(),
  constraint periodos_fechas check (fin > inicio),
  constraint periodos_sin_solape exclude using gist (daterange(inicio, fin, '[]') with &&)
);

----------------------------------------------------------------------------
-- Clases: día ISO (1 lunes ... 7 domingo) y hora de pared de Europa/Madrid (R1, R11).
----------------------------------------------------------------------------
create table public.clases (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias (id),
  nombre text not null check (length(btrim(nombre)) > 0),
  dia smallint not null check (dia between 1 and 7),
  hora time not null,
  profesor_id uuid references public.perfiles (id),
  activa boolean not null default true,
  creada_en timestamptz not null default now()
);
create index clases_academia_idx on public.clases (academia_id);
create index clases_profesor_idx on public.clases (profesor_id);
create unique index clases_nombre_por_academia on public.clases (academia_id, lower(nombre));

----------------------------------------------------------------------------
-- Matrículas (R2): `desde` cuenta desde su semana; `hasta` deja de contar desde su semana.
----------------------------------------------------------------------------
create table public.matriculas (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles (id),
  clase_id uuid not null references public.clases (id),
  desde date not null,
  hasta date,
  creada_en timestamptz not null default now(),
  constraint matriculas_fechas check (hasta is null or hasta > desde)
);
create index matriculas_alumno_idx on public.matriculas (alumno_id);
create index matriculas_clase_idx on public.matriculas (clase_id);
create unique index matriculas_una_abierta on public.matriculas (alumno_id, clase_id) where hasta is null;

----------------------------------------------------------------------------
-- Sesiones (RN12, RN13). Una sesión con asistencia no se borra, solo se cancela (CA3):
-- ese bloqueo llega con la tabla de asistencias (spec 003) y en la RPC de la T6.
----------------------------------------------------------------------------
create type public.estado_sesion as enum ('activa', 'cancelada');

create table public.sesiones (
  id uuid primary key default gen_random_uuid(),
  clase_id uuid not null references public.clases (id),
  fecha date not null,
  hora time not null,
  inicio timestamptz not null,
  estado public.estado_sesion not null default 'activa',
  es_extra boolean not null default false,
  sustituto_id uuid references public.perfiles (id),
  creada_en timestamptz not null default now(),
  unique (clase_id, fecha, hora)
);
create index sesiones_fecha_idx on public.sesiones (clase_id, fecha);

----------------------------------------------------------------------------
-- Festivos de la academia (R7).
----------------------------------------------------------------------------
create table public.festivos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias (id),
  fecha date not null,
  nombre text,
  unique (academia_id, fecha)
);

----------------------------------------------------------------------------
-- Ludosport+ y federado por periodo (R8).
----------------------------------------------------------------------------
create table public.alumno_periodo (
  alumno_id uuid not null references public.perfiles (id),
  periodo_id uuid not null references public.periodos (id),
  ludosport_plus boolean not null default false,
  federado boolean not null default false,
  actualizado_por uuid references public.perfiles (id),
  actualizado_en timestamptz not null default now(),
  primary key (alumno_id, periodo_id)
);

----------------------------------------------------------------------------
-- RLS: solo lectura. El profesor ve sus clases y sesiones, no matrículas ni datos de alumnos.
----------------------------------------------------------------------------
create function public.academia_de_clase(p_clase uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select academia_id from public.clases where id = p_clase;
$$;
revoke all on function public.academia_de_clase(uuid) from public, anon;
grant execute on function public.academia_de_clase(uuid) to authenticated;

alter table public.periodos enable row level security;
alter table public.clases enable row level security;
alter table public.matriculas enable row level security;
alter table public.sesiones enable row level security;
alter table public.festivos enable row level security;
alter table public.alumno_periodo enable row level security;

create policy periodos_lectura on public.periodos
  for select to authenticated using (public.rol_actual() is not null);

create policy clases_rector on public.clases
  for select to authenticated using (public.rol_actual() = 'rector');
create policy clases_academia on public.clases
  for select to authenticated
  using (public.rol_actual() in ('dean', 'alumno') and academia_id = public.academia_actual());
create policy clases_profesor on public.clases
  for select to authenticated
  using (public.rol_actual() = 'profesor' and profesor_id = (select auth.uid()));

create policy matriculas_rector on public.matriculas
  for select to authenticated using (public.rol_actual() = 'rector');
create policy matriculas_dean on public.matriculas
  for select to authenticated
  using (public.rol_actual() = 'dean' and public.academia_de_clase(clase_id) = public.academia_actual());
create policy matriculas_propias on public.matriculas
  for select to authenticated using (alumno_id = (select auth.uid()) and public.rol_actual() = 'alumno');

create policy sesiones_rector on public.sesiones
  for select to authenticated using (public.rol_actual() = 'rector');
create policy sesiones_academia on public.sesiones
  for select to authenticated
  using (
    public.rol_actual() in ('dean', 'alumno')
    and public.academia_de_clase(clase_id) = public.academia_actual()
  );
create policy sesiones_profesor on public.sesiones
  for select to authenticated
  using (
    public.rol_actual() = 'profesor'
    and (
      sustituto_id = (select auth.uid())
      or exists (
        select 1 from public.clases c
        where c.id = clase_id and c.profesor_id = (select auth.uid())
      )
    )
  );

create policy festivos_rector on public.festivos
  for select to authenticated using (public.rol_actual() = 'rector');
create policy festivos_academia on public.festivos
  for select to authenticated
  using (academia_id = public.academia_actual());

create policy alumno_periodo_rector on public.alumno_periodo
  for select to authenticated using (public.rol_actual() = 'rector');
create policy alumno_periodo_dean on public.alumno_periodo
  for select to authenticated
  using (
    public.rol_actual() = 'dean'
    and exists (
      select 1 from public.perfiles p
      where p.id = alumno_id and p.academia_id = public.academia_actual()
    )
  );
create policy alumno_periodo_propio on public.alumno_periodo
  for select to authenticated using (alumno_id = (select auth.uid()) and public.rol_actual() = 'alumno');

-- Sin acceso anónimo y sin escrituras directas: Supabase concede ALL por defecto en public.
revoke all on public.periodos, public.clases, public.matriculas, public.sesiones,
  public.festivos, public.alumno_periodo from anon, authenticated;
grant select on public.periodos, public.clases, public.matriculas, public.sesiones,
  public.festivos, public.alumno_periodo to authenticated;
