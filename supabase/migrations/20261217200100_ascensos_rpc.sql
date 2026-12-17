-- Spec 009, T3: propuestas de ascenso (profesor) y su aprobación (Dean, Rector).

-- Alumnos con sus formas y rango, según quién pregunta (HU1, R7, R15). El profesor solo ve
-- a los alumnos matriculados en sus clases y nunca más datos que el nombre.
create function public.niveles_visibles()
returns table (
  alumno_id uuid, nombre text, academia_id uuid,
  rango public.rango_alumno, formas public.forma_codigo[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.nombre, p.academia_id, public.rango_de(p.id), public.formas_de(p.id)
    from public.perfiles p
   where p.rol = 'alumno' and p.estado = 'activo'
     and (
       public.rol_actual() = 'rector'
       or (public.rol_actual() = 'dean' and p.academia_id = public.academia_actual())
       or (public.rol_actual() = 'alumno' and p.id = (select auth.uid()))
       or (public.rol_actual() = 'profesor' and exists (
             select 1 from public.matriculas m
               join public.clases c on c.id = m.clase_id
              where m.alumno_id = p.id and c.profesor_id = (select auth.uid())
                and (m.hasta is null or m.hasta > (now() at time zone 'Europe/Madrid')::date)))
     )
   order by p.nombre;
$$;

create function public.proponer_ascenso(
  p_alumno uuid, p_tipo text, p_forma public.forma_codigo default null, p_rango public.rango_alumno default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_rangos public.rango_alumno[] := enum_range(null::public.rango_alumno);
  v_actual public.rango_alumno;
begin
  if public.rol_actual() is distinct from 'profesor' then
    raise exception 'Solo el profesor propone ascensos' using errcode = '42501';
  end if;
  -- R7: solo alumnos de sus clases. Mismo error si no existe, para no revelar nada.
  if not exists (select 1 from public.niveles_visibles() n where n.alumno_id = p_alumno) then
    raise exception 'No tienes permiso sobre este alumno' using errcode = '42501';
  end if;

  if p_tipo = 'forma' and p_forma is not null and p_rango is null then
    perform public.transicion_forma(public.formas_de(p_alumno), p_forma); -- ASCENSO_INVALIDO
  elsif p_tipo = 'rango' and p_rango is not null and p_forma is null then
    v_actual := public.rango_de(p_alumno);
    if v_rangos[array_position(v_rangos, v_actual) + 1] is distinct from p_rango then
      raise exception 'ASCENSO_INVALIDO' using errcode = '22023';
    end if;
  else
    raise exception 'ASCENSO_INVALIDO' using errcode = '22023';
  end if;

  begin
    insert into public.propuestas_ascenso (alumno_id, tipo, forma, rango, propuesto_por)
    values (p_alumno, p_tipo, p_forma, p_rango, (select auth.uid()))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'ASCENSO_PENDIENTE' using errcode = '22023'; -- R10
  end;
  return v_id;
end;
$$;

create function public.cancelar_ascenso(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.propuestas_ascenso
     set estado = 'cancelada', resuelta_por = (select auth.uid()), resuelta_en = now()
   where id = p_id and propuesto_por = (select auth.uid()) and estado = 'pendiente';
  if not found then
    raise exception 'No tienes permiso sobre esta propuesta' using errcode = '42501';
  end if;
end;
$$;

-- Propuestas con nombres: el profesor las suyas, el Dean las de su academia, el Rector todas.
create function public.ascensos_visibles()
returns table (
  id uuid, alumno_id uuid, alumno_nombre text, tipo text,
  forma public.forma_codigo, rango public.rango_alumno,
  propuesto_por uuid, propuesto_nombre text, estado public.estado_ascenso, motivo text,
  creada_en timestamptz, resuelta_en timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.alumno_id, a.nombre, s.tipo, s.forma, s.rango, s.propuesto_por, pr.nombre,
         s.estado, s.motivo, s.creada_en, s.resuelta_en
    from public.propuestas_ascenso s
    join public.perfiles a on a.id = s.alumno_id
    join public.perfiles pr on pr.id = s.propuesto_por
   where public.rol_actual() in ('profesor', 'dean', 'rector')
     and (
       public.rol_actual() = 'rector'
       or (public.rol_actual() = 'dean' and a.academia_id = public.academia_actual())
       or (public.rol_actual() = 'profesor' and s.propuesto_por = (select auth.uid()))
     )
   order by (s.estado = 'pendiente') desc, s.creada_en desc
   limit 200;
$$;

create function public.puede_resolver_ascenso(p_alumno uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.rol_actual() = 'rector'
      or (public.rol_actual() = 'dean' and public.academia_de_alumno(p_alumno) is not distinct from public.academia_actual());
$$;

create function public.fijar_nivel(p_alumno uuid, p_formas public.forma_codigo[], p_rango public.rango_alumno)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.alumno_formas where alumno_id = p_alumno;
  insert into public.alumno_formas (alumno_id, forma) select p_alumno, unnest(p_formas);
  insert into public.alumno_rangos (alumno_id, rango) values (p_alumno, p_rango)
  on conflict (alumno_id) do update set rango = excluded.rango, actualizado_en = now();
end;
$$;

create function public.aprobar_ascenso(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.propuestas_ascenso;
  v_formas public.forma_codigo[];
  v_rango public.rango_alumno;
  v_nuevas public.forma_codigo[];
  v_rangos public.rango_alumno[] := enum_range(null::public.rango_alumno);
  v_antes jsonb;
  v_despues jsonb;
begin
  select * into s from public.propuestas_ascenso where id = p_id for update;
  if not found or not public.puede_resolver_ascenso(s.alumno_id) then
    raise exception 'No tienes permiso sobre esta propuesta' using errcode = '42501';
  end if;
  if s.estado <> 'pendiente' then
    raise exception 'ASCENSO_RESUELTO' using errcode = '22023';
  end if;
  if not exists (select 1 from public.perfiles where id = s.alumno_id and estado = 'activo') then
    raise exception 'CUENTA_NO_ACTIVA' using errcode = '22023';
  end if;

  v_formas := public.formas_de(s.alumno_id);
  v_rango := public.rango_de(s.alumno_id);
  v_nuevas := v_formas;
  if s.tipo = 'forma' then
    v_nuevas := public.transicion_forma(v_formas, s.forma); -- R2 a R5 sobre el estado actual
    perform public.fijar_nivel(s.alumno_id, v_nuevas, v_rango);
    v_despues := jsonb_build_object('formas', v_nuevas, 'rango', v_rango);
  else
    if v_rangos[array_position(v_rangos, v_rango) + 1] is distinct from s.rango then
      raise exception 'ASCENSO_INVALIDO' using errcode = '22023';
    end if;
    perform public.fijar_nivel(s.alumno_id, v_formas, s.rango);
    v_despues := jsonb_build_object('formas', v_formas, 'rango', s.rango);
  end if;
  v_antes := jsonb_build_object('formas', v_formas, 'rango', v_rango);

  update public.propuestas_ascenso
     set estado = 'aprobada', antes = v_antes, despues = v_despues,
         resuelta_por = (select auth.uid()), resuelta_en = now()
   where id = s.id;
  insert into public.auditoria (tabla, registro, antes, despues, usuario)
  values ('niveles', s.alumno_id::text, v_antes, v_despues, (select auth.uid()));
end;
$$;

create function public.rechazar_ascenso(p_id uuid, p_motivo text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.propuestas_ascenso;
begin
  select * into s from public.propuestas_ascenso where id = p_id for update;
  if not found or not public.puede_resolver_ascenso(s.alumno_id) then
    raise exception 'No tienes permiso sobre esta propuesta' using errcode = '42501';
  end if;
  if s.estado <> 'pendiente' then
    raise exception 'ASCENSO_RESUELTO' using errcode = '22023';
  end if;
  update public.propuestas_ascenso
     set estado = 'rechazada', motivo = nullif(btrim(p_motivo), ''),
         resuelta_por = (select auth.uid()), resuelta_en = now()
   where id = s.id;
end;
$$;

-- Decisión 3: ajuste directo del Dean (su academia) o el Rector, sin examen.
create function public.ajustar_nivel(p_alumno uuid, p_formas public.forma_codigo[], p_rango public.rango_alumno)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes jsonb;
begin
  if not exists (select 1 from public.perfiles where id = p_alumno and rol = 'alumno' and estado = 'activo')
     or not public.puede_resolver_ascenso(p_alumno) then
    raise exception 'No tienes permiso sobre este alumno' using errcode = '42501';
  end if;
  if not public.conjunto_formas_valido(p_formas) or p_rango is null then
    raise exception 'ASCENSO_INVALIDO' using errcode = '22023';
  end if;
  v_antes := jsonb_build_object('formas', public.formas_de(p_alumno), 'rango', public.rango_de(p_alumno));
  perform public.fijar_nivel(p_alumno, p_formas, p_rango);
  insert into public.auditoria (tabla, registro, antes, despues, usuario)
  values ('niveles', p_alumno::text, v_antes,
    jsonb_build_object('formas', p_formas, 'rango', p_rango), (select auth.uid()));
end;
$$;

revoke all on function public.puede_resolver_ascenso(uuid) from public, anon, authenticated;
revoke all on function public.fijar_nivel(uuid, public.forma_codigo[], public.rango_alumno) from public, anon, authenticated;
revoke all on function public.niveles_visibles() from public, anon;
revoke all on function public.proponer_ascenso(uuid, text, public.forma_codigo, public.rango_alumno) from public, anon;
revoke all on function public.cancelar_ascenso(uuid) from public, anon;
revoke all on function public.ascensos_visibles() from public, anon;
revoke all on function public.aprobar_ascenso(uuid) from public, anon;
revoke all on function public.rechazar_ascenso(uuid, text) from public, anon;
revoke all on function public.ajustar_nivel(uuid, public.forma_codigo[], public.rango_alumno) from public, anon;
grant execute on function public.niveles_visibles() to authenticated;
grant execute on function public.proponer_ascenso(uuid, text, public.forma_codigo, public.rango_alumno) to authenticated;
grant execute on function public.cancelar_ascenso(uuid) to authenticated;
grant execute on function public.ascensos_visibles() to authenticated;
grant execute on function public.aprobar_ascenso(uuid) to authenticated;
grant execute on function public.rechazar_ascenso(uuid, text) to authenticated;
grant execute on function public.ajustar_nivel(uuid, public.forma_codigo[], public.rango_alumno) to authenticated;
