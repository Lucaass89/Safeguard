-- Faro anota cada consulta antes de hacérsela al modelo, de a una por vez: así el tope por día vale también cuando llegan varias juntas.
-- Además del tope por cuenta y por conexión, hay uno entre todas las cuentas. Devuelve el número de la consulta, o nulo si se llegó a un tope.

create index if not exists safelink_faro_uso_creado_idx
  on public.safelink_faro_uso (creado_en desc);

create or replace function public.safelink_faro_reservar(
  p_usuario uuid,
  p_ip text,
  p_max_usuario integer,
  p_max_ip integer,
  p_max_total integer
)
returns bigint
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_desde timestamptz := now() - interval '24 hours';
  v_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext('safelink_faro_reservar'));

  if (select count(*) from public.safelink_faro_uso u where u.usuario_id = p_usuario and u.creado_en >= v_desde) >= p_max_usuario
    or (select count(*) from public.safelink_faro_uso u where u.ip = p_ip and u.creado_en >= v_desde) >= p_max_ip
    or (select count(*) from public.safelink_faro_uso u where u.creado_en >= v_desde) >= p_max_total
  then
    return null;
  end if;

  insert into public.safelink_faro_uso (usuario_id, ip)
  values (p_usuario, p_ip)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.safelink_faro_reservar(uuid, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.safelink_faro_reservar(uuid, text, integer, integer, integer) to service_role;
