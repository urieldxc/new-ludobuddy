-- Spec 007, T8: ajuste manual del saldo y concesión excepcional de un recuperable (R7, HU5, CA9).

create function public.ajustar_saldo(p_alumno uuid, p_periodo uuid, p_cantidad integer, p_motivo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  perform public.exigir_gestion(public.academia_de_alumno(p_alumno));
  if p_cantidad is null or p_cantidad = 0 then
    raise exception 'La cantidad debe ser distinta de 0' using errcode = '22023';
  end if;
  if btrim(coalesce(p_motivo, '')) = '' then
    raise exception 'MOTIVO_OBLIGATORIO: indica el motivo del ajuste' using errcode = '22023';
  end if;
  if not exists (select 1 from public.periodos where id = p_periodo) then
    raise exception 'El periodo no existe' using errcode = '22023';
  end if;
  insert into public.movimientos_saldo (alumno_id, periodo_id, tipo, cantidad, motivo, creado_por)
  values (p_alumno, p_periodo, 'ajuste', p_cantidad, btrim(p_motivo), v_yo);
  insert into public.auditoria (tabla, registro, antes, despues, usuario)
  values ('saldo', p_alumno::text, null,
          jsonb_build_object('tipo', 'ajuste', 'cantidad', p_cantidad, 'motivo', btrim(p_motivo), 'periodo', p_periodo), v_yo);
end;
$$;

-- Concede un recuperable a una falta sin aviso (RN30). Solo una vez por alumno y sesión.
create function public.conceder_recuperable(p_sesion uuid, p_alumno uuid, p_motivo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  v_periodo uuid;
begin
  perform public.exigir_gestion(public.academia_de_alumno(p_alumno));
  if not exists (
    select 1 from public.asistencias
     where sesion_id = p_sesion and alumno_id = p_alumno and tipo = 'regular' and estado = 'ausente' and not con_aviso
  ) then
    raise exception 'Solo se concede a una falta sin aviso de una clase regular' using errcode = '22023';
  end if;
  if coalesce((select sum(cantidad) from public.movimientos_saldo
                where alumno_id = p_alumno and sesion_id = p_sesion and tipo = 'concedido'), 0) > 0 then
    raise exception 'CONCEDIDO: esta falta ya tiene un recuperable concedido' using errcode = '23505';
  end if;
  v_periodo := public.periodo_de_fecha((select fecha from public.sesiones where id = p_sesion));
  insert into public.movimientos_saldo (alumno_id, periodo_id, tipo, cantidad, motivo, sesion_id, creado_por)
  values (p_alumno, v_periodo, 'concedido', 1, nullif(btrim(coalesce(p_motivo, '')), ''), p_sesion, v_yo);
  insert into public.auditoria (tabla, registro, antes, despues, usuario)
  values ('saldo', p_alumno::text, null,
          jsonb_build_object('tipo', 'concedido', 'cantidad', 1, 'sesion', p_sesion, 'motivo', p_motivo), v_yo);
end;
$$;

create function public.deshacer_concesion(p_sesion uuid, p_alumno uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  v_periodo uuid;
begin
  perform public.exigir_gestion(public.academia_de_alumno(p_alumno));
  if coalesce((select sum(cantidad) from public.movimientos_saldo
                where alumno_id = p_alumno and sesion_id = p_sesion and tipo = 'concedido'), 0) <= 0 then
    raise exception 'No hay una concesión que deshacer' using errcode = '22023';
  end if;
  v_periodo := public.periodo_de_fecha((select fecha from public.sesiones where id = p_sesion));
  insert into public.movimientos_saldo (alumno_id, periodo_id, tipo, cantidad, motivo, sesion_id, creado_por)
  values (p_alumno, v_periodo, 'concedido', -1, 'Concesión deshecha', p_sesion, v_yo);
  insert into public.auditoria (tabla, registro, antes, despues, usuario)
  values ('saldo', p_alumno::text, jsonb_build_object('tipo', 'concedido', 'cantidad', 1, 'sesion', p_sesion),
          jsonb_build_object('tipo', 'concedido', 'cantidad', -1, 'sesion', p_sesion), v_yo);
end;
$$;

revoke all on function public.ajustar_saldo(uuid, uuid, integer, text) from public, anon;
revoke all on function public.conceder_recuperable(uuid, uuid, text) from public, anon;
revoke all on function public.deshacer_concesion(uuid, uuid) from public, anon;
grant execute on function public.ajustar_saldo(uuid, uuid, integer, text) to authenticated;
grant execute on function public.conceder_recuperable(uuid, uuid, text) to authenticated;
grant execute on function public.deshacer_concesion(uuid, uuid) to authenticated;
