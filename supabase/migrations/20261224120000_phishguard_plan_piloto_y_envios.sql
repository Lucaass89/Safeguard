alter table public.organizaciones
  add column if not exists plan_hasta timestamptz,
  add column if not exists plan_avisos jsonb not null default '{}'::jsonb;

alter table public.pagos_phishguard
  add column if not exists cubre_hasta timestamptz;

alter table public.eventos_simulacion
  add column if not exists envio_tomado_en timestamptz,
  add column if not exists envio_error text;

comment on column public.organizaciones.plan_hasta is
  'Hasta cuándo puede mandar campañas. Vacío: sin vencimiento.';

create or replace function public.phishguard_precio_centavos(p_personas integer)
returns integer
language sql
immutable
set search_path to ''
as $$
  select greatest(
    p_personas * case
      when p_personas <= 100 then 118
      when p_personas <= 300 then 100
      when p_personas <= 600 then 83
      else 65
    end,
    2942
  );
$$;

create or replace function public.phishguard_fin_del_dia(p_momento timestamptz)
returns timestamptz
language sql
immutable
set search_path to ''
as $$
  select (
    date_trunc('day', p_momento at time zone 'America/Argentina/Buenos_Aires')
    + interval '1 day' - interval '1 second'
  ) at time zone 'America/Argentina/Buenos_Aires';
$$;

create or replace function public.phishguard_plan_vigente(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce((
    select o.plan_hasta is null or o.plan_hasta > now()
    from public.organizaciones o
    where o.id = p_org
  ), false);
$$;

create or replace function public.phishguard_plan_con_pago(p_org uuid, p_personas integer)
returns timestamptz
language sql
stable
security definer
set search_path to ''
as $$
  select case
    when o.plan_hasta is null then null
    else public.phishguard_fin_del_dia(
      now() + interval '30 days'
      + greatest(o.plan_hasta - now(), interval '0')
        * least(
            1,
            public.phishguard_precio_centavos(coalesce(o.usuarios_contratados, 25))::double precision
              / public.phishguard_precio_centavos(p_personas)
          )
    )
  end
  from public.organizaciones o
  where o.id = p_org;
$$;

create or replace function public.phishguard_ver_pago(p_personas integer)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_org uuid := public.phishguard_org_id();
  v_hoy timestamptz;
begin
  if v_org is null or p_personas is null or p_personas not between 1 and 10000 then
    return null;
  end if;

  select o.plan_hasta into v_hoy from public.organizaciones o where o.id = v_org;

  return jsonb_build_object(
    'hoy', v_hoy,
    'con_pago', public.phishguard_plan_con_pago(v_org, p_personas)
  );
end;
$$;

create or replace function public.phishguard_acreditar_pago(
  p_usuario uuid,
  p_pago text,
  p_monto numeric,
  p_personas integer
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_org uuid;
  v_correo text;
  v_datos jsonb;
  v_hasta timestamptz;
begin
  if p_usuario is null or coalesce(btrim(p_pago), '') = ''
     or p_personas is null or p_personas not between 1 and 10000 then
    raise exception 'Faltan datos del pago.';
  end if;

  perform pg_advisory_xact_lock(hashtext('phishguard_pago:' || p_usuario::text));

  select p.organizacion_id into v_org
  from public.pagos_phishguard p
  where p.pago_mp = p_pago;

  if found then
    select o.plan_hasta into v_hasta from public.organizaciones o where o.id = v_org;
    return jsonb_build_object('nuevo', false, 'plan_hasta', v_hasta);
  end if;

  select s.datos into v_datos
  from public.phishguard_solicitudes s
  where s.auth_user_id = p_usuario;

  select ua.organizacion_id into v_org
  from public.usuarios_admin ua
  where ua.auth_user_id = p_usuario;

  if v_org is null then
    select u.email into v_correo from auth.users u where u.id = p_usuario;
    if coalesce(v_correo, '') = '' then
      raise exception 'No encontré la cuenta del pago.';
    end if;

    insert into public.organizaciones (nombre_empresa, plan_id, estado_suscripcion, usuarios_contratados, plan_hasta)
    values (coalesce(nullif(v_datos->>'nombre_empresa', ''), 'Mi organización'), 'Inicial', 'activa', p_personas, now())
    returning id into v_org;

    insert into public.usuarios_admin (organizacion_id, auth_user_id, nombre, email, rol)
    values (v_org, p_usuario, split_part(v_correo, '@', 1), v_correo, 'Admin_Principal');
  end if;

  perform 1 from public.organizaciones o where o.id = v_org for update;

  v_hasta := public.phishguard_plan_con_pago(v_org, p_personas);

  update public.organizaciones
     set estado_suscripcion = 'activa',
         usuarios_contratados = p_personas,
         plan_hasta = v_hasta
   where id = v_org;

  insert into public.pagos_phishguard (
    auth_user_id, organizacion_id, medio, monto, moneda, es_prueba, pago_mp, personas, cubre_hasta
  ) values (
    p_usuario, v_org, 'mercado_pago', p_monto, 'ARS', false, p_pago, p_personas, v_hasta
  );

  if v_datos is not null then
    begin
      perform public.phishguard_aplicar_empresa(v_org, v_datos);
      delete from public.phishguard_solicitudes where auth_user_id = p_usuario;
    exception when others then
      raise warning 'El pago quedó registrado, pero no se aplicaron los datos de la empresa: %', sqlerrm;
    end;
  end if;

  return jsonb_build_object('nuevo', true, 'plan_hasta', v_hasta);
end;
$$;

create or replace function public.phishguard_habilitar_piloto(
  p_correo text,
  p_nombre text default null,
  p_personas integer default 50,
  p_dias integer default 60
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_correo text := lower(btrim(coalesce(p_correo, '')));
  v_nombre text := nullif(btrim(coalesce(p_nombre, '')), '');
  v_usuario record;
  v_org record;
  v_id uuid;
  v_hasta timestamptz;
begin
  if p_personas is null or p_personas not between 1 and 500 then
    raise exception 'Un piloto cubre de 1 a 500 personas.';
  end if;
  if p_dias is null or p_dias not between 1 and 180 then
    raise exception 'Un piloto dura de 1 a 180 días.';
  end if;

  select u.id, u.email, u.raw_user_meta_data into v_usuario
  from auth.users u
  where lower(u.email) = v_correo;

  if v_usuario.id is null then
    raise exception 'No hay una cuenta de SafeGuard con ese correo. Pedile que la cree y volvé a correr esto.';
  end if;

  v_hasta := public.phishguard_fin_del_dia(now() + make_interval(days => p_dias));

  select o.id, o.nombre_empresa, o.estado_suscripcion, o.plan_hasta into v_org
  from public.usuarios_admin ua
  join public.organizaciones o on o.id = ua.organizacion_id
  where ua.auth_user_id = v_usuario.id
  for update of o;

  if v_org.id is not null then
    if v_org.estado_suscripcion = 'activa' and (v_org.plan_hasta is null or v_org.plan_hasta > now()) then
      raise exception 'Esa cuenta ya tiene un plan activo. No hace falta un piloto.';
    end if;
    update public.organizaciones
       set estado_suscripcion = 'prueba_gratis',
           usuarios_contratados = p_personas,
           nombre_empresa = coalesce(v_nombre, nombre_empresa),
           plan_hasta = v_hasta
     where id = v_org.id;
    v_id := v_org.id;
  else
    insert into public.organizaciones (nombre_empresa, plan_id, estado_suscripcion, usuarios_contratados, plan_hasta)
    values (coalesce(v_nombre, 'Mi organización'), 'Inicial', 'prueba_gratis', p_personas, v_hasta)
    returning id into v_id;

    insert into public.usuarios_admin (organizacion_id, auth_user_id, nombre, email, rol)
    values (
      v_id,
      v_usuario.id,
      coalesce(
        nullif(btrim(coalesce(v_usuario.raw_user_meta_data->>'full_name', v_usuario.raw_user_meta_data->>'name', '')), ''),
        split_part(v_usuario.email, '@', 1)
      ),
      v_usuario.email,
      'Admin_Principal'
    );
  end if;

  return jsonb_build_object(
    'organizacion', (select o.nombre_empresa from public.organizaciones o where o.id = v_id),
    'personas', p_personas,
    'hasta', to_char(v_hasta at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YYYY')
  );
end;
$$;

create or replace function public.campanas_exigir_plan()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if not new.es_refuerzo and not public.phishguard_plan_vigente(new.organizacion_id) then
    raise exception using
      errcode = 'SG002',
      message = 'Tu plan terminó y las campañas están en pausa. Para mandar otra, pagá un mes desde Tu empresa.';
  end if;
  return new;
end;
$$;

create or replace function public.eventos_exigir_plan()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_org uuid;
begin
  select c.organizacion_id into v_org from public.campanas c where c.id = new.campana_id;
  if not public.phishguard_plan_vigente(v_org) then
    raise exception using
      errcode = 'SG002',
      message = 'Tu plan terminó y las campañas están en pausa. Para mandar otra, pagá un mes desde Tu empresa.';
  end if;
  return new;
end;
$$;

drop trigger if exists campanas_exigir_plan on public.campanas;
create trigger campanas_exigir_plan
before insert on public.campanas
for each row
execute function public.campanas_exigir_plan();

drop trigger if exists eventos_exigir_plan on public.eventos_simulacion;
create trigger eventos_exigir_plan
before insert on public.eventos_simulacion
for each row
execute function public.eventos_exigir_plan();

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

create or replace function public.phishguard_al_caer()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if (new.hizo_clic and not coalesce(old.hizo_clic, false))
     or (new.ingreso_datos and not coalesce(old.ingreso_datos, false)) then
    begin
      perform public.phishguard_programar_refuerzo(new.campana_id, new.empleado_id);
    exception when others then
      raise warning 'El clic quedó registrado, pero no se programó el refuerzo: %', sqlerrm;
    end;
  end if;
  return new;
end;
$$;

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
    select c.id, c.extra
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
    from jsonb_array_elements_text(coalesce(v_camp.extra->'pendientes', '[]'::jsonb)) as pendiente(valor)
    join public.empleados e
      on e.id = pendiente.valor::uuid
     and e.organizacion_id = p_org
     and e.estado = 'activo'
    on conflict (campana_id, empleado_id) do nothing;
    get diagnostics v_personas = row_count;

    update public.campanas
       set estado = case when v_personas > 0 then 'en_proceso' else 'finalizada' end,
           fecha_inicio = now(),
           extra = jsonb_set(coalesce(extra, '{}'::jsonb), '{pendientes}', '[]'::jsonb)
     where id = v_camp.id;

    v_n := v_n + 1;
  end loop;

  return v_n;
end;
$$;

create or replace function public.phishguard_activar_refuerzos()
returns integer
language sql
security definer
set search_path to ''
as $$
  select public.phishguard_activar_refuerzos_de(public.phishguard_org_id());
$$;

create or replace function public.phishguard_lanzar_refuerzo(p_campana_id uuid)
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_org uuid := public.phishguard_org_id();
begin
  if v_org is null then
    raise exception 'No hay empresa';
  end if;

  if not public.phishguard_plan_vigente(v_org) then
    raise exception using
      errcode = 'SG002',
      message = 'Tu plan terminó y las campañas están en pausa. Para mandar el refuerzo, pagá un mes desde Tu empresa.';
  end if;

  update public.campanas
     set fecha_inicio = now(),
         extra = jsonb_set(coalesce(extra, '{}'::jsonb), '{aviso_en}', to_jsonb(now()))
   where id = p_campana_id
     and organizacion_id = v_org
     and es_refuerzo
     and estado = 'programada';

  return public.phishguard_activar_refuerzos_de(v_org);
end;
$$;

create or replace function public.phishguard_sin_mandar(p_campana uuid)
returns integer
language sql
stable
security definer
set search_path to ''
as $$
  select count(*)::integer
  from public.eventos_simulacion ev
  join public.empleados e on e.id = ev.empleado_id
  where ev.campana_id = p_campana
    and not ev.mail_enviado
    and ev.envio_error is null
    and not (ev.hizo_clic or ev.ingreso_datos or ev.completo_capacitacion or ev.vio_reconocimiento)
    and e.estado = 'activo'
    and btrim(e.email) <> '';
$$;

create or replace function public.phishguard_tomar_envio(p_campana uuid)
returns table (evento_id uuid, token text, correo text)
language sql
security definer
set search_path to ''
as $$
  with elegido as (
    select ev.id, e.email
    from public.eventos_simulacion ev
    join public.empleados e on e.id = ev.empleado_id
    where ev.campana_id = p_campana
      and not ev.mail_enviado
      and ev.envio_error is null
      and not (ev.hizo_clic or ev.ingreso_datos or ev.completo_capacitacion or ev.vio_reconocimiento)
      and (ev.envio_tomado_en is null or ev.envio_tomado_en < now() - interval '5 minutes')
      and e.estado = 'activo'
      and btrim(e.email) <> ''
    order by ev.envio_tomado_en nulls first, ev.id
    limit 1
    for update of ev skip locked
  )
  update public.eventos_simulacion ev
     set envio_tomado_en = now()
    from elegido
   where ev.id = elegido.id
  returning ev.id, ev.token_unico, btrim(elegido.email);
$$;

create or replace function public.phishguard_anotar_envio(p_evento uuid, p_error text default null)
returns void
language sql
security definer
set search_path to ''
as $$
  update public.eventos_simulacion
     set mail_enviado = p_error is null,
         envio_error = left(p_error, 300)
   where id = p_evento;
$$;

create or replace function public.phishguard_soltar_envios(p_eventos uuid[])
returns void
language sql
security definer
set search_path to ''
as $$
  update public.eventos_simulacion
     set envio_tomado_en = null
   where id = any (p_eventos) and not mail_enviado;
$$;

create or replace function public.phishguard_reintentar_envios(p_campana uuid)
returns void
language sql
security definer
set search_path to ''
as $$
  update public.eventos_simulacion
     set envio_error = null,
         envio_tomado_en = null
   where campana_id = p_campana
     and not mail_enviado
     and envio_error is not null;
$$;

create or replace function public.phishguard_refuerzos_por_mandar()
returns table (campana_id uuid, organizacion_id uuid)
language plpgsql
security definer
set search_path to ''
as $$
begin
  perform public.phishguard_activar_refuerzos_de(o.id)
  from (
    select distinct c.organizacion_id as id
    from public.campanas c
    where c.es_refuerzo
      and c.estado = 'programada'
      and c.fecha_inicio <= now()
      and c.fecha_inicio > now() - interval '15 days'
  ) o;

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

create or replace function public.phishguard_marcar_aviso(p_campana uuid, p_avisado boolean default true)
returns boolean
language plpgsql
security definer
set search_path to ''
as $$
begin
  if p_avisado then
    update public.campanas
       set extra = jsonb_set(coalesce(extra, '{}'::jsonb), '{aviso_en}', to_jsonb(now()))
     where id = p_campana and extra->'aviso_en' is null;
  else
    update public.campanas set extra = extra - 'aviso_en' where id = p_campana;
  end if;
  return found;
end;
$$;

create or replace function public.phishguard_avisos_de_plan()
returns table (organizacion_id uuid, nombre text, tipo text, piloto boolean, hasta timestamptz, correos text[])
language sql
stable
security definer
set search_path to ''
as $$
  select
    o.id,
    o.nombre_empresa,
    aviso.tipo,
    o.estado_suscripcion = 'prueba_gratis',
    o.plan_hasta,
    array(
      select distinct lower(btrim(ua.email))
      from public.usuarios_admin ua
      where ua.organizacion_id = o.id and ua.rol ilike 'admin%' and btrim(ua.email) <> ''
    )
  from public.organizaciones o
  cross join lateral (
    select case when o.plan_hasta > now() then 'por_terminar' else 'termino' end as tipo
  ) aviso
  where o.plan_hasta between now() - interval '7 days' and now() + interval '7 days'
    and (o.plan_avisos->>aviso.tipo)::timestamptz is distinct from o.plan_hasta;
$$;

create or replace function public.phishguard_anotar_aviso_de_plan(p_org uuid, p_tipo text)
returns void
language sql
security definer
set search_path to ''
as $$
  update public.organizaciones
     set plan_avisos = jsonb_set(plan_avisos, array[p_tipo], to_jsonb(plan_hasta))
   where id = p_org and p_tipo in ('por_terminar', 'termino');
$$;

create or replace function public.phishguard_tablero()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_org uuid := public.phishguard_org_id();
  v_fila record;
begin
  if v_org is null then
    return jsonb_build_object(
      'organizacion', null,
      'empleados', '[]'::jsonb,
      'eventos', '[]'::jsonb,
      'campanas', '[]'::jsonb
    );
  end if;

  select nombre_empresa, usuarios_contratados, estado_suscripcion, plan_hasta into v_fila
  from public.organizaciones
  where id = v_org;

  return jsonb_build_object(
    'organizacion', jsonb_build_object(
      'id', v_org,
      'nombre_empresa', v_fila.nombre_empresa,
      'usuarios_contratados', v_fila.usuarios_contratados,
      'estado_suscripcion', v_fila.estado_suscripcion,
      'plan_hasta', v_fila.plan_hasta
    ),
    'empleados', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', e.id,
          'nombre', e.nombre,
          'departamento', coalesce(e.departamento, 'General')
        )
        order by coalesce(e.departamento, 'General'), e.nombre
      )
      from public.empleados e
      where e.organizacion_id = v_org
        and e.estado = 'activo'
    ), '[]'::jsonb),
    'eventos', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', ev.id,
          'empleado_id', ev.empleado_id,
          'campana_id', ev.campana_id,
          'hizo_clic', ev.hizo_clic,
          'ingreso_datos', ev.ingreso_datos,
          'completo_capacitacion', ev.completo_capacitacion,
          'vio_reconocimiento', ev.vio_reconocimiento,
          'fecha_evento', ev.fecha_evento
        )
      )
      from public.eventos_simulacion ev
      join public.campanas c on c.id = ev.campana_id
      where c.organizacion_id = v_org
        and (
          c.canal <> 'email'
          or ev.mail_enviado
          or ev.hizo_clic
          or ev.ingreso_datos
          or ev.completo_capacitacion
          or ev.vio_reconocimiento
        )
    ), '[]'::jsonb),
    'campanas', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', c.id,
          'es_refuerzo', c.es_refuerzo,
          'nombre_campana', c.nombre_campana,
          'canal', c.canal,
          'creado_en', case
            when c.es_refuerzo and c.estado <> 'programada' then coalesce(c.fecha_inicio, c.creado_en)
            else c.creado_en
          end
        )
      )
      from public.campanas c
      where c.organizacion_id = v_org
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.phishguard_diario_clave_valida(p_clave text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce(char_length(p_clave) >= 32 and exists (
    select 1 from vault.decrypted_secrets
    where name = 'phishguard_diario_clave' and decrypted_secret = p_clave
  ), false);
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.phishguard_precio_centavos(integer)',
    'public.phishguard_fin_del_dia(timestamptz)',
    'public.phishguard_plan_vigente(uuid)',
    'public.phishguard_plan_con_pago(uuid, integer)',
    'public.phishguard_acreditar_pago(uuid, text, numeric, integer)',
    'public.phishguard_habilitar_piloto(text, text, integer, integer)',
    'public.phishguard_programar_refuerzo(uuid, uuid)',
    'public.phishguard_activar_refuerzos_de(uuid)',
    'public.phishguard_sin_mandar(uuid)',
    'public.phishguard_tomar_envio(uuid)',
    'public.phishguard_anotar_envio(uuid, text)',
    'public.phishguard_soltar_envios(uuid[])',
    'public.phishguard_reintentar_envios(uuid)',
    'public.phishguard_refuerzos_por_mandar()',
    'public.phishguard_marcar_aviso(uuid, boolean)',
    'public.phishguard_avisos_de_plan()',
    'public.phishguard_anotar_aviso_de_plan(uuid, text)',
    'public.phishguard_diario_clave_valida(text)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array[
    'public.campanas_exigir_plan()',
    'public.eventos_exigir_plan()',
    'public.phishguard_al_caer()'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.phishguard_ver_pago(integer)',
    'public.phishguard_activar_refuerzos()',
    'public.phishguard_lanzar_refuerzo(uuid)',
    'public.phishguard_tablero()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'phishguard_diario_clave') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'phishguard_diario_clave',
      'Clave con la que la tarea programada llama a phishguard-diario');
  end if;
end;
$$;

select cron.schedule(
  'phishguard-diario',
  '7 13-15 * * 1-5',
  $cron$
    select net.http_post(
      url := 'https://axbwxsghgxcqhjxckqcp.supabase.co/functions/v1/phishguard-diario',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-sg-diario', (select decrypted_secret from vault.decrypted_secrets where name = 'phishguard_diario_clave')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 150000
    );
  $cron$
);
