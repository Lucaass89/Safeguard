alter table public.plantillas_phishing
  add column if not exists organizacion_id uuid references public.organizaciones(id) on delete cascade;

create index if not exists plantillas_phishing_organizacion_idx
  on public.plantillas_phishing (organizacion_id)
  where organizacion_id is not null;

create or replace function public.phishguard_es_admin()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select exists (
    select 1
    from public.usuarios_admin ua
    where ua.auth_user_id = auth.uid()
      and ua.rol ilike 'admin%'
  );
$$;

revoke all on function public.phishguard_es_admin() from public, anon;
grant execute on function public.phishguard_es_admin() to authenticated, service_role;

drop policy if exists tpl_select on public.plantillas_phishing;
create policy tpl_select on public.plantillas_phishing
  for select to authenticated
  using (organizacion_id is null or organizacion_id = public.phishguard_org_id());

drop policy if exists tpl_insert_amenaza on public.plantillas_phishing;
create policy tpl_insert_amenaza on public.plantillas_phishing
  for insert to authenticated
  with check (
    organizacion_id is null
    and amenaza_dominio is not null
    and exists (
      select 1 from public.amenazas a
      where a.dominio = plantillas_phishing.amenaza_dominio
        and a.nivel = 'rojo'
    )
  );

drop policy if exists tpl_insert_organizacion on public.plantillas_phishing;
create policy tpl_insert_organizacion on public.plantillas_phishing
  for insert to authenticated
  with check (
    organizacion_id is not null
    and organizacion_id = public.phishguard_org_id()
    and amenaza_dominio is null
    and public.phishguard_es_admin()
  );

create or replace function public.campanas_plantilla_visible()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if new.plantilla_id is not null and exists (
    select 1
    from public.plantillas_phishing p
    where p.id = new.plantilla_id
      and p.organizacion_id is not null
      and p.organizacion_id <> new.organizacion_id
  ) then
    raise exception 'Esa plantilla es de otra organización.';
  end if;
  return new;
end;
$$;

revoke all on function public.campanas_plantilla_visible() from public, anon, authenticated;

drop trigger if exists campanas_plantilla_visible on public.campanas;
create trigger campanas_plantilla_visible
  before insert or update of plantilla_id, organizacion_id on public.campanas
  for each row execute function public.campanas_plantilla_visible();

create or replace function public.phishguard_programar_refuerzo(p_campana_id uuid, p_empleado_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_camp record;
  v_refuerzo record;
  v_plantilla uuid;
  v_pendientes uuid[];
begin
  if not exists (
    select 1
    from public.empleados
    where id = p_empleado_id
      and estado = 'activo'
  ) then
    return;
  end if;

  select id, organizacion_id, canal, plantilla_id, es_refuerzo, nombre_campana
  into v_camp
  from public.campanas
  where id = p_campana_id;

  if v_camp.id is null or v_camp.es_refuerzo then
    return;
  end if;

  select id into v_plantilla
  from public.plantillas_phishing
  where (canal = v_camp.canal or canal = 'todos')
    and nivel_dificultad = 'alto'
    and (organizacion_id is null or organizacion_id = v_camp.organizacion_id)
    and (v_camp.plantilla_id is null or id <> v_camp.plantilla_id)
  order by creado_en
  limit 1;

  if v_plantilla is null then
    select id into v_plantilla
    from public.plantillas_phishing
    where nivel_dificultad = 'alto'
      and (organizacion_id is null or organizacion_id = v_camp.organizacion_id)
    limit 1;
  end if;

  if v_plantilla is null then
    v_plantilla := v_camp.plantilla_id;
  end if;

  select id, extra, estado
  into v_refuerzo
  from public.campanas
  where origen_campana_id = p_campana_id
    and es_refuerzo
  limit 1;

  if v_refuerzo.id is null then
    insert into public.campanas (
      organizacion_id, plantilla_id, nombre_campana, estado, canal,
      origen_campana_id, es_refuerzo, fecha_inicio, extra
    ) values (
      v_camp.organizacion_id,
      v_plantilla,
      format('Refuerzo · %s', v_camp.nombre_campana),
      'programada',
      v_camp.canal,
      p_campana_id,
      true,
      now() + interval '21 days',
      jsonb_build_object('pendientes', jsonb_build_array(p_empleado_id))
    );
    return;
  end if;

  v_pendientes := array(
    select jsonb_array_elements_text(coalesce(v_refuerzo.extra->'pendientes', '[]'::jsonb))::uuid
  );

  if p_empleado_id = any (v_pendientes) then
    return;
  end if;

  if exists (
    select 1 from public.eventos_simulacion
    where campana_id = v_refuerzo.id and empleado_id = p_empleado_id
  ) then
    return;
  end if;

  if v_refuerzo.estado = 'en_proceso' then
    insert into public.eventos_simulacion (campana_id, empleado_id, token_unico)
    values (
      v_refuerzo.id,
      p_empleado_id,
      encode(extensions.gen_random_bytes(16), 'hex')
    );
  else
    update public.campanas
      set extra = jsonb_set(
        coalesce(extra, '{}'::jsonb),
        '{pendientes}',
        coalesce(extra->'pendientes', '[]'::jsonb) || to_jsonb(p_empleado_id)
      )
    where id = v_refuerzo.id;
  end if;
end;
$function$;
