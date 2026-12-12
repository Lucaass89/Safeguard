alter table public.amenazas add column if not exists visto_en timestamptz;

alter table public.amenazas drop constraint if exists amenazas_origen_check;
alter table public.amenazas
  add constraint amenazas_origen_check
  check (origen in ('safelink', 'reporte', 'safe_browsing', 'virustotal', 'openphish'));

create index if not exists amenazas_origen_visto_idx on public.amenazas (origen, visto_en);

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'safelink_listas_clave') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'safelink_listas_clave',
      'Clave con la que la tarea programada llama a safelink-listas');
  end if;
end;
$$;

create or replace function public.phishguard_inspirar_plantillas()
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_n integer;
begin
  insert into public.plantillas_phishing (
    titulo, asunto_mail, remitente_falso, cuerpo_html,
    nivel_dificultad, categoria, canal, amenaza_dominio, metadata
  )
  select
    format('Estafa real: %s', a.dominio),
    format('Reclamo pendiente — %s', a.dominio),
    format('Soporte %s', a.dominio),
    format('Hola, te escribe %s. Tenés un reclamo pendiente. Entrá ahora o se vence el plazo: {link}', a.dominio),
    'alto', 'AMENAZA_REAL', 'whatsapp', a.dominio,
    jsonb_build_object('lesson', jsonb_build_object(
      'titulo', format('Esta estafa ya circuló: %s', a.dominio),
      'cuerpo', format(
        'SafeLink marcó %s en rojo%s. El mensaje apura y usa un nombre que parece conocido. Nadie de un sitio serio te pide por WhatsApp que entres a un link así.',
        a.dominio,
        case when a.motivo is not null then format(' (%s)', a.motivo) else '' end
      )
    ))
  from public.amenazas a
  where a.nivel = 'rojo'
    and a.origen in ('safelink', 'reporte')
    and not exists (select 1 from public.plantillas_phishing p where p.amenaza_dominio = a.dominio);

  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

create or replace function public.phishguard_al_reportar_amenaza()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if new.nivel = 'rojo' and new.origen in ('safelink', 'reporte') then
    perform public.phishguard_inspirar_plantillas();
  end if;
  return new;
end;
$$;

drop trigger if exists phishguard_al_reportar_amenaza on public.amenazas;

create trigger phishguard_al_reportar_amenaza
after insert or update of nivel, origen
on public.amenazas
for each row
execute function public.phishguard_al_reportar_amenaza();

create or replace function public.safelink_listas_clave_valida(p_clave text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce(char_length(p_clave) >= 32 and exists (
    select 1 from vault.decrypted_secrets
    where name = 'safelink_listas_clave' and decrypted_secret = p_clave
  ), false);
$$;

create or replace function public.safelink_cargar_lista(p_origen text, p_dominios text[], p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_nuevos integer;
  v_vistos integer;
  v_borrados integer;
begin
  if p_origen is null or p_origen not in ('openphish') then
    raise exception 'Origen desconocido';
  end if;

  if coalesce(cardinality(p_dominios), 0) = 0 or cardinality(p_dominios) > 5000 then
    raise exception 'La lista llegó vacía o demasiado grande';
  end if;

  with entrada as (
    select distinct lower(trim(dominio)) as dominio
    from unnest(p_dominios) as dominio
    where char_length(trim(dominio)) between 3 and 253
      and lower(trim(dominio)) ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$'
  ),
  cargados as (
    insert into public.amenazas (dominio, nivel, motivo, origen, veces_reportado, visto_en)
    select dominio, 'rojo', left(p_motivo, 500), p_origen, 1, now()
    from entrada
    on conflict (dominio) do update
      set visto_en = now(),
          actualizada_en = now(),
          nivel = 'rojo',
          motivo = excluded.motivo
      where public.amenazas.origen = p_origen
    returning (xmax = 0) as nuevo
  )
  select count(*) filter (where nuevo), count(*) filter (where not nuevo)
  into v_nuevos, v_vistos
  from cargados;

  delete from public.amenazas
  where origen = p_origen
    and veces_reportado = 1
    and visto_en < now() - interval '3 days';
  get diagnostics v_borrados = row_count;

  return jsonb_build_object('nuevos', v_nuevos, 'actualizados', v_vistos, 'borrados', v_borrados);
end;
$$;

revoke all on function public.safelink_listas_clave_valida(text) from public, anon, authenticated;
revoke all on function public.safelink_cargar_lista(text, text[], text) from public, anon, authenticated;
grant execute on function public.safelink_listas_clave_valida(text) to service_role;
grant execute on function public.safelink_cargar_lista(text, text[], text) to service_role;

create extension if not exists pg_net;
create extension if not exists pg_cron;

select cron.schedule(
  'safelink-listas',
  '23 */6 * * *',
  $cron$
    select net.http_post(
      url := 'https://axbwxsghgxcqhjxckqcp.supabase.co/functions/v1/safelink-listas',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-sg-listas', (select decrypted_secret from vault.decrypted_secrets where name = 'safelink_listas_clave')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 60000
    );
  $cron$
);
