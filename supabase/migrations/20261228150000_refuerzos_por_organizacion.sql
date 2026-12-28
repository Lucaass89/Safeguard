-- El navegador solo crea y borra campañas: lo que decide la base (los refuerzos, sus pendientes y cómo le fue a cada persona) no se
-- escribe desde ahí. Las pantallas usan únicamente estas columnas.

revoke insert, update on public.campanas from authenticated;
grant insert (id, organizacion_id, plantilla_id, nombre_campana, estado, canal, fecha_inicio) on public.campanas to authenticated;

revoke insert, update on public.eventos_simulacion from authenticated;
grant insert (campana_id, empleado_id, token_unico) on public.eventos_simulacion to authenticated;

-- Cada envío une una campaña con una persona de la misma organización, lo escriba quien lo escriba.

create or replace function public.eventos_misma_organizacion()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if not exists (
    select 1
    from public.campanas c
    join public.empleados e on e.organizacion_id = c.organizacion_id
    where c.id = new.campana_id and e.id = new.empleado_id
  ) then
    raise exception 'Esa persona no es de la organización de la campaña.';
  end if;
  return new;
end;
$$;

revoke all on function public.eventos_misma_organizacion() from public, anon, authenticated;

drop trigger if exists eventos_misma_organizacion on public.eventos_simulacion;
create trigger eventos_misma_organizacion
before insert or update of campana_id, empleado_id on public.eventos_simulacion
for each row
execute function public.eventos_misma_organizacion();

-- El refuerzo se busca solo entre las campañas de la misma organización.

create or replace function public.phishguard_programar_refuerzo(p_campana_id uuid, p_empleado_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_camp record;
  v_refuerzo uuid;
  v_plantilla uuid;
begin
  if not exists (
    select 1 from public.empleados where id = p_empleado_id and estado = 'activo'
  ) then
    return;
  end if;

  perform pg_advisory_xact_lock(hashtext('phishguard_refuerzo:' || p_campana_id::text));

  select id, organizacion_id, canal, plantilla_id, es_refuerzo, nombre_campana
  into v_camp
  from public.campanas
  where id = p_campana_id;

  if v_camp.id is null or v_camp.es_refuerzo then
    return;
  end if;

  if exists (
    select 1
    from public.campanas c
    where c.origen_campana_id = p_campana_id
      and c.organizacion_id = v_camp.organizacion_id
      and c.es_refuerzo
      and (
        coalesce(c.extra->'pendientes', '[]'::jsonb) ? p_empleado_id::text
        or exists (
          select 1
          from public.eventos_simulacion ev
          where ev.campana_id = c.id and ev.empleado_id = p_empleado_id
        )
      )
  ) then
    return;
  end if;

  select c.id into v_refuerzo
  from public.campanas c
  where c.origen_campana_id = p_campana_id
    and c.organizacion_id = v_camp.organizacion_id
    and c.es_refuerzo
    and c.estado = 'programada'
    and c.fecha_inicio > now() + interval '7 days'
  order by c.fecha_inicio desc
  limit 1;

  if v_refuerzo is not null then
    update public.campanas
       set extra = jsonb_set(
         coalesce(extra, '{}'::jsonb),
         '{pendientes}',
         coalesce(extra->'pendientes', '[]'::jsonb) || to_jsonb(p_empleado_id::text)
       )
     where id = v_refuerzo;
    return;
  end if;

  select p.id into v_plantilla
  from public.plantillas_phishing p
  where p.nivel_dificultad = 'alto'
    and (p.organizacion_id is null or p.organizacion_id = v_camp.organizacion_id)
    and (v_camp.plantilla_id is null or p.id <> v_camp.plantilla_id)
  order by
    (p.canal = v_camp.canal or p.canal = 'todos') desc,
    exists (
      select 1
      from public.campanas usada
      where usada.organizacion_id = v_camp.organizacion_id and usada.plantilla_id = p.id
    ),
    p.creado_en
  limit 1;

  insert into public.campanas (
    organizacion_id, plantilla_id, nombre_campana, estado, canal,
    origen_campana_id, es_refuerzo, fecha_inicio, extra
  ) values (
    v_camp.organizacion_id,
    coalesce(v_plantilla, v_camp.plantilla_id),
    format('Refuerzo · %s', v_camp.nombre_campana),
    'programada',
    v_camp.canal,
    p_campana_id,
    true,
    now() + interval '21 days',
    jsonb_build_object('pendientes', jsonb_build_array(p_empleado_id::text))
  );
end;
$$;

-- Un pendiente que no es de una persona del equipo se saltea en lugar de cortar la tarea.

create or replace function public.phishguard_activar_refuerzos_de(p_org uuid)
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_camp record;
  v_personas integer;
  v_n integer := 0;
begin
  if p_org is null or not public.phishguard_plan_vigente(p_org) then
    return 0;
  end if;

  for v_camp in
    select
      c.id,
      case when jsonb_typeof(c.extra) = 'object' then c.extra else '{}'::jsonb end as extra,
      case when jsonb_typeof(c.extra->'pendientes') = 'array' then c.extra->'pendientes' else '[]'::jsonb end as pendientes
    from public.campanas c
    where c.organizacion_id = p_org
      and c.es_refuerzo
      and c.estado = 'programada'
      and c.fecha_inicio <= now()
      and c.fecha_inicio > now() - interval '15 days'
    for update skip locked
  loop
    insert into public.eventos_simulacion (campana_id, empleado_id, token_unico)
    select v_camp.id, e.id, encode(extensions.gen_random_bytes(16), 'hex')
    from jsonb_array_elements_text(v_camp.pendientes) as pendiente(valor)
    join public.empleados e
      on e.id::text = pendiente.valor
     and e.organizacion_id = p_org
     and e.estado = 'activo'
    on conflict (campana_id, empleado_id) do nothing;
    get diagnostics v_personas = row_count;

    update public.campanas
       set estado = case when v_personas > 0 then 'en_proceso' else 'finalizada' end,
           fecha_inicio = now(),
           extra = jsonb_set(v_camp.extra, '{pendientes}', '[]'::jsonb)
     where id = v_camp.id;

    v_n := v_n + 1;
  end loop;

  return v_n;
end;
$$;

-- Si a una organización no se le pueden preparar los refuerzos, las demás igual reciben los suyos.

create or replace function public.phishguard_refuerzos_por_mandar()
returns table (campana_id uuid, organizacion_id uuid)
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_org uuid;
begin
  for v_org in
    select distinct c.organizacion_id
    from public.campanas c
    where c.es_refuerzo
      and c.estado = 'programada'
      and c.fecha_inicio <= now()
      and c.fecha_inicio > now() - interval '15 days'
  loop
    begin
      perform public.phishguard_activar_refuerzos_de(v_org);
    exception when others then
      raise warning 'No se prepararon los refuerzos de la organización %: %', v_org, sqlerrm;
    end;
  end loop;

  return query
    select c.id, c.organizacion_id
    from public.campanas c
    where c.es_refuerzo
      and c.estado = 'en_proceso'
      and c.fecha_inicio > now() - interval '15 days'
      and c.extra->'aviso_en' is null
      and public.phishguard_plan_vigente(c.organizacion_id)
      and exists (select 1 from public.eventos_simulacion ev where ev.campana_id = c.id)
    order by c.fecha_inicio;
end;
$$;
