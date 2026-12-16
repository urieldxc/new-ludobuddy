-- Spec 003, T4: configuración, avisos, asistencias e invitados. Solo lectura por RLS;
-- las escrituras van por RPC (T5 a T8). El profesor accede solo por RPC.

create table public.config (
  clave text primary key,
  valor text not null
);
insert into public.config (clave, valor) values ('plazo_correccion_horas', '24');
alter table public.config enable row level security;
create policy config_lectura on public.config
  for select to authenticated using (public.rol_actual() is not null);

create function public.plazo_correccion_horas()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select valor::integer from public.config where clave = 'plazo_correccion_horas'), 24);
$$;

create type public.estado_asistencia as enum ('presente', 'ausente');
create type public.tipo_asistencia as enum ('regular', 'recuperacion');

create table public.avisos (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles (id),
  sesion_id uuid not null references public.sesiones (id),
  creado_en timestamptz not null default now(),
  unique (alumno_id, sesion_id)
);

-- Un único registro por alumno y sesión (RN1). Solo un ausente puede llevar la marca "con aviso".
create table public.asistencias (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references public.sesiones (id),
  alumno_id uuid not null references public.perfiles (id),
  estado public.estado_asistencia not null,
  con_aviso boolean not null default false,
  tipo public.tipo_asistencia not null default 'regular',
  registrado_por uuid references public.perfiles (id),
  registrado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (sesion_id, alumno_id),
  constraint asistencias_aviso_solo_ausente check (not con_aviso or estado = 'ausente')
);
create index asistencias_alumno_idx on public.asistencias (alumno_id);

-- Invitados a clase de prueba: no son alumnos (R7). Un correo y un teléfono, una sola prueba.
create table public.invitados (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias (id),
  sesion_id uuid not null references public.sesiones (id),
  nombre text not null check (length(btrim(nombre)) > 0),
  correo text not null,
  telefono text not null,
  creado_por uuid references public.perfiles (id),
  creado_en timestamptz not null default now(),
  constraint invitados_correo_unico unique (correo),
  constraint invitados_telefono_unico unique (telefono)
);
create index invitados_sesion_idx on public.invitados (sesion_id);

create table public.asistencia_invitados (
  invitado_id uuid primary key references public.invitados (id),
  asistio boolean not null,
  es_menor boolean not null default false,
  tutor_consentimiento boolean,
  tutor_contacto text,
  registrado_por uuid references public.perfiles (id),
  registrado_en timestamptz not null default now(),
  constraint asistencia_invitados_tutor check (
    not (asistio and es_menor)
    or (tutor_consentimiento is true and length(btrim(coalesce(tutor_contacto, ''))) > 0)
  )
);

create function public.academia_de_sesion(p_sesion uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.academia_id from public.sesiones s join public.clases c on c.id = s.clase_id where s.id = p_sesion;
$$;
revoke all on function public.academia_de_sesion(uuid) from public, anon;
grant execute on function public.academia_de_sesion(uuid) to authenticated;

alter table public.avisos enable row level security;
alter table public.asistencias enable row level security;
alter table public.invitados enable row level security;
alter table public.asistencia_invitados enable row level security;

create policy avisos_propios on public.avisos
  for select to authenticated using (alumno_id = (select auth.uid()) and public.rol_actual() = 'alumno');
create policy avisos_rector on public.avisos
  for select to authenticated using (public.rol_actual() = 'rector');
create policy avisos_dean on public.avisos
  for select to authenticated
  using (public.rol_actual() = 'dean' and public.academia_de_sesion(sesion_id) = public.academia_actual());

create policy asistencias_propias on public.asistencias
  for select to authenticated using (alumno_id = (select auth.uid()) and public.rol_actual() = 'alumno');
create policy asistencias_rector on public.asistencias
  for select to authenticated using (public.rol_actual() = 'rector');
create policy asistencias_dean on public.asistencias
  for select to authenticated
  using (public.rol_actual() = 'dean' and public.academia_de_sesion(sesion_id) = public.academia_actual());

create policy invitados_rector on public.invitados
  for select to authenticated using (public.rol_actual() = 'rector');
create policy invitados_dean on public.invitados
  for select to authenticated
  using (public.rol_actual() = 'dean' and academia_id = public.academia_actual());

create policy asistencia_invitados_rector on public.asistencia_invitados
  for select to authenticated using (public.rol_actual() = 'rector');
create policy asistencia_invitados_dean on public.asistencia_invitados
  for select to authenticated
  using (
    public.rol_actual() = 'dean'
    and exists (select 1 from public.invitados i where i.id = invitado_id and i.academia_id = public.academia_actual())
  );

revoke all on public.config, public.avisos, public.asistencias, public.invitados,
  public.asistencia_invitados from anon, authenticated;
grant select on public.config, public.avisos, public.asistencias, public.invitados,
  public.asistencia_invitados to authenticated;
