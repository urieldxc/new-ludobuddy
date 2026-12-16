-- Spec 007, T5: movimientos de saldo e inscripciones a recuperaciones. Solo lectura por RLS;
-- las escrituras van por RPC. El profesor no lee ninguna de las dos (CA6).

create type public.tipo_movimiento as enum ('generado', 'usado', 'devuelto', 'concedido', 'perdido', 'ajuste');

-- Periodo al que pertenece una fecha (el de la sesión que origina el movimiento).
create function public.periodo_de_fecha(p_fecha date)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.periodos where p_fecha between inicio and fin;
$$;
revoke all on function public.periodo_de_fecha(date) from public, anon;
grant execute on function public.periodo_de_fecha(date) to authenticated;

-- Academia de origen del alumno: la suya, esté donde esté recuperando (R9).
create function public.academia_de_alumno(p_alumno uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select academia_id from public.perfiles where id = p_alumno;
$$;
revoke all on function public.academia_de_alumno(uuid) from public, anon;
grant execute on function public.academia_de_alumno(uuid) to authenticated;

create table public.movimientos_saldo (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles (id),
  periodo_id uuid not null references public.periodos (id),
  tipo public.tipo_movimiento not null,
  -- Siempre positiva salvo en `ajuste` y en la corrección de un generado (R8).
  cantidad integer not null check (cantidad <> 0),
  motivo text,
  sesion_id uuid references public.sesiones (id),
  creado_por uuid references public.perfiles (id),
  creado_en timestamptz not null default now(),
  constraint movimientos_ajuste_con_motivo check (tipo <> 'ajuste' or length(btrim(coalesce(motivo, ''))) > 0)
);
create index movimientos_saldo_alumno on public.movimientos_saldo (alumno_id, periodo_id);

create table public.inscripciones_recuperacion (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles (id),
  sesion_id uuid not null references public.sesiones (id),
  creada_en timestamptz not null default now(),
  unique (alumno_id, sesion_id)
);

alter table public.movimientos_saldo enable row level security;
alter table public.inscripciones_recuperacion enable row level security;

create policy movimientos_propios on public.movimientos_saldo
  for select to authenticated using (alumno_id = (select auth.uid()) and public.rol_actual() = 'alumno');
create policy movimientos_rector on public.movimientos_saldo
  for select to authenticated using (public.rol_actual() = 'rector');
create policy movimientos_dean on public.movimientos_saldo
  for select to authenticated
  using (public.rol_actual() = 'dean' and public.academia_de_alumno(alumno_id) = public.academia_actual());

create policy inscripciones_propias on public.inscripciones_recuperacion
  for select to authenticated using (alumno_id = (select auth.uid()) and public.rol_actual() = 'alumno');
create policy inscripciones_rector on public.inscripciones_recuperacion
  for select to authenticated using (public.rol_actual() = 'rector');
-- El Dean ve a sus alumnos y a los visitantes de las sesiones de su academia solo por la lista (RPC).
create policy inscripciones_dean on public.inscripciones_recuperacion
  for select to authenticated
  using (public.rol_actual() = 'dean' and public.academia_de_alumno(alumno_id) = public.academia_actual());

revoke all on public.movimientos_saldo, public.inscripciones_recuperacion from anon, authenticated;
grant select on public.movimientos_saldo, public.inscripciones_recuperacion to authenticated;

-- Decisión 5 de la spec 007: el Dean lee la auditoría de las listas, los invitados y el saldo de su academia.
create policy auditoria_dean on public.auditoria
  for select to authenticated
  using (
    public.rol_actual() = 'dean'
    and case tabla
      when 'asistencias' then public.academia_de_sesion(split_part(registro, '/', 1)::uuid) = public.academia_actual()
      when 'asistencia_invitados' then exists (
        select 1 from public.invitados i where i.id = registro::uuid and i.academia_id = public.academia_actual())
      when 'saldo' then public.academia_de_alumno(registro::uuid) = public.academia_actual()
      else false
    end
  );
