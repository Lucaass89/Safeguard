-- Los errores que ve la gente quedan anotados sin cuenta, sin dirección IP y sin lo que escribió.
-- La tarea vigilar de GitHub lee solo cuántos hubo, con vigilancia_estado, y abre un aviso.

create table public.errores_app (
  id bigint generated always as identity primary key,
  creado_en timestamptz not null default now(),
  tipo text not null check (tipo in ('pantalla', 'servidor', 'navegador')),
  mensaje text not null check (char_length(mensaje) between 1 and 300),
  ruta text not null check (char_length(ruta) between 1 and 80),
  navegador text not null check (char_length(navegador) between 1 and 60)
);

create index errores_app_creado_idx on public.errores_app (creado_en desc);

alter table public.errores_app enable row level security;
revoke all on public.errores_app from public, anon, authenticated;

create or replace function public.error_registrar(p_tipo text, p_mensaje text, p_ruta text, p_navegador text)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  if p_tipo is null or p_tipo not in ('pantalla', 'servidor', 'navegador') or coalesce(btrim(p_mensaje), '') = '' then
    return;
  end if;

  perform pg_advisory_xact_lock(hashtext('error_registrar'));
  if (select count(*) from public.errores_app e where e.creado_en > now() - interval '1 hour') >= 200 then
    return;
  end if;
  delete from public.errores_app e where e.creado_en < now() - interval '30 days';

  insert into public.errores_app (tipo, mensaje, ruta, navegador)
  values (
    p_tipo,
    left(btrim(p_mensaje), 300),
    left(coalesce(nullif(btrim(p_ruta), ''), '/'), 80),
    left(coalesce(nullif(btrim(p_navegador), ''), 'Otro'), 60)
  );
end;
$$;

revoke all on function public.error_registrar(text, text, text, text) from public;
grant execute on function public.error_registrar(text, text, text, text) to anon, authenticated;

create or replace function public.vigilancia_estado(p_desde timestamptz default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_desde timestamptz := greatest(coalesce(p_desde, now() - interval '24 hours'), now() - interval '24 hours');
begin
  return jsonb_build_object(
    'pantalla', (select count(*) from public.errores_app e where e.tipo = 'pantalla' and e.creado_en > v_desde),
    'servidor', (select count(*) from public.errores_app e where e.tipo = 'servidor' and e.creado_en > v_desde),
    'navegador', (select count(*) from public.errores_app e where e.tipo = 'navegador' and e.creado_en > v_desde),
    'tareas',
      (select count(*) from cron.job_run_details d where d.status = 'failed' and d.start_time > v_desde)
      + (select count(*) from net._http_response r
         where r.created > v_desde and (r.timed_out or r.error_msg is not null or r.status_code >= 400))
  );
end;
$$;

revoke all on function public.vigilancia_estado(timestamptz) from public;
grant execute on function public.vigilancia_estado(timestamptz) to anon, authenticated;
