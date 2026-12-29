-- La base le pide a GitHub, cada 15 minutos, que corra la tarea vigilar: las tareas programadas de GitHub se demoran o no salen.
-- El token se guarda a mano en el Vault, con el nombre vigilar_github_token. Mientras no esté, no se pide nada.

create table public.vigilar_pedidos (
  id bigint primary key,
  creado_en timestamptz not null default now()
);

alter table public.vigilar_pedidos enable row level security;
revoke all on public.vigilar_pedidos from public, anon, authenticated;

create or replace function public.vigilar_disparar()
returns bigint
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_token text;
  v_id bigint;
begin
  select btrim(s.decrypted_secret, E' \t\r\n') into v_token
  from vault.decrypted_secrets s
  where s.name = 'vigilar_github_token';

  if coalesce(v_token, '') = '' then
    return null;
  end if;

  delete from public.vigilar_pedidos p where p.creado_en < now() - interval '2 days';

  v_id := net.http_post(
    url := 'https://api.github.com/repos/Lucaass89/Safeguard/actions/workflows/vigilar.yml/dispatches',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28',
      'User-Agent', 'vigilar',
      'Authorization', 'Bearer ' || v_token
    ),
    body := '{"ref": "main", "inputs": {"prueba": "false"}}'::jsonb,
    timeout_milliseconds := 20000
  );
  insert into public.vigilar_pedidos (id) values (v_id) on conflict (id) do update set creado_en = now();
  return v_id;
end;
$$;

revoke all on function public.vigilar_disparar() from public, anon, authenticated;

-- Un pedido suelto a GitHub que falla no es para avisar; tres, sí: el token venció o se borró.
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
      + (select count(*) filter (where p.id is null) + count(p.id) / 3
         from net._http_response r
         left join public.vigilar_pedidos p on p.id = r.id
         where r.created > v_desde and (r.timed_out or r.error_msg is not null or r.status_code >= 400))
  );
end;
$$;

select cron.schedule('vigilar', '0,15,30,45 * * * *', $cron$select public.vigilar_disparar();$cron$);
