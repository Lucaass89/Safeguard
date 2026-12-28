-- Una organización solo carga personas, y solo les manda simulaciones, en los correos que aprobó el equipo: un dominio propio entero o, para
-- quien usa un correo personal, su dirección. El panel los muestra, pero el navegador no escribe en organizaciones: se aprueban desde acá.

alter table public.organizaciones
  add column if not exists dominios_aprobados text[] not null default '{}',
  add column if not exists correos_aprobados text[] not null default '{}';

-- Un proveedor de correo personal nunca es el dominio de una organización: aprobarlo dejaría escribirle a cualquiera.

create or replace function public.phishguard_dominios_aprobables(p_dominios text[])
returns boolean
language sql
immutable
set search_path to ''
as $$
  select coalesce(bool_and(coalesce(
    d = lower(d)
    and d ~ '^[^[:space:]@/:.]+(\.[^[:space:]@/:.]+)+$'
    and split_part(d, '.', 1) not in (
      'www', 'gmail', 'googlemail', 'hotmail', 'outlook', 'live', 'msn', 'yahoo', 'ymail', 'rocketmail', 'icloud', 'aol', 'gmx',
      'protonmail', 'tutanota', 'yandex'
    )
    and d not in (
      'me.com', 'mac.com', 'privaterelay.appleid.com', 'proton.me', 'pm.me', 'tuta.io', 'tuta.com', 'tutamail.com', 'mail.com', 'zoho.com',
      'zohomail.com', 'mail.ru', 'fastmail.com', 'hey.com', 'duck.com', 'qq.com', '163.com', 'uol.com.br', 'terra.com', 'terra.com.ar',
      'yopmail.com', 'mailinator.com', 'fibertel.com.ar', 'speedy.com.ar', 'arnet.com.ar', 'ciudad.com.ar'
    ),
    false
  )), true)
  from unnest(p_dominios) d;
$$;

alter table public.organizaciones drop constraint if exists organizaciones_dominios_aprobados_check;
alter table public.organizaciones
  add constraint organizaciones_dominios_aprobados_check check (public.phishguard_dominios_aprobables(dominios_aprobados));

-- Quienes ya estaban cargados y quienes administran siguen igual: sus direcciones quedan aprobadas una por una. Los dominios los aprueba el
-- equipo con phishguard_aprobar_correos.

update public.organizaciones o
   set correos_aprobados = coalesce((
     select array_agg(distinct d.correo order by d.correo)
     from (
       select lower(btrim(e.email)) as correo
       from public.empleados e
       where e.organizacion_id = o.id
       union all
       select lower(btrim(u.email))
       from public.usuarios_admin ua
       join auth.users u on u.id = ua.auth_user_id
       where ua.organizacion_id = o.id and u.email_confirmed_at is not null
     ) d
     where d.correo ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
   ), '{}')
 where o.dominios_aprobados = '{}' and o.correos_aprobados = '{}';

create or replace function public.phishguard_correo_aprobado(p_org uuid, p_correo text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1
    from public.organizaciones o
    where o.id = p_org
      and p_correo ~ '^[^[:space:]@]+@[^[:space:]@]+$'
      and (lower(split_part(p_correo, '@', 2)) = any (o.dominios_aprobados) or lower(p_correo) = any (o.correos_aprobados))
  );
$$;

create or replace function public.empleados_correo_aprobado()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if tg_op = 'UPDATE'
     and new.email = old.email
     and new.organizacion_id = old.organizacion_id
     and (new.estado <> 'activo' or old.estado = 'activo') then
    return new;
  end if;

  if not public.phishguard_correo_aprobado(new.organizacion_id, new.email) then
    raise exception using
      errcode = 'SG003',
      message = format(
        'No podemos sumar a %s: su dominio no está aprobado para tu empresa. Si trabaja con ustedes, escribinos y lo aprobamos.',
        new.email
      );
  end if;

  return new;
end;
$$;

drop trigger if exists empleados_correo_aprobado on public.empleados;
create trigger empleados_correo_aprobado
before insert or update of email, organizacion_id, estado on public.empleados
for each row
execute function public.empleados_correo_aprobado();

-- Al quitar a una persona, o al borrar su cuenta quien administra, su dirección tampoco queda entre las aprobadas.

create or replace function public.phishguard_olvidar_correo()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  update public.organizaciones o
     set correos_aprobados = array_remove(o.correos_aprobados, lower(old.email))
   where o.id = old.organizacion_id
     and lower(old.email) = any (o.correos_aprobados)
     and not exists (
       select 1 from public.usuarios_admin ua where ua.organizacion_id = o.id and lower(ua.email) = lower(old.email)
     )
     and not exists (
       select 1 from public.empleados e where e.organizacion_id = o.id and lower(e.email) = lower(old.email)
     );
  return null;
end;
$$;

drop trigger if exists empleados_olvidar_correo on public.empleados;
create trigger empleados_olvidar_correo
after delete on public.empleados
for each row
execute function public.phishguard_olvidar_correo();

drop trigger if exists usuarios_admin_olvidar_correo on public.usuarios_admin;
create trigger usuarios_admin_olvidar_correo
after delete on public.usuarios_admin
for each row
execute function public.phishguard_olvidar_correo();

-- Desde el navegador se suman personas y se aprueban o rechazan las pendientes, nada más: el correo de alguien ya cargado no se cambia.

revoke insert, update on public.empleados from authenticated;
grant insert (organizacion_id, nombre, email, departamento), update (estado) on public.empleados to authenticated;

create or replace function public.phishguard_importar_empleados(p_filas jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_org uuid;
  v_rol text;
  v_fila jsonb;
  v_nombre text;
  v_email text;
  v_area text;
  v_cargadas integer := 0;
  v_omitidas integer := 0;
  v_errores integer := 0;
  v_sin_lugar integer := 0;
  v_sin_aprobar integer := 0;
begin
  v_org := public.phishguard_org_id();
  if v_org is null then
    raise exception 'No hay empresa';
  end if;

  select ua.rol into v_rol
  from public.usuarios_admin ua
  where ua.auth_user_id = auth.uid();

  if v_rol is null or v_rol not ilike 'admin%' then
    raise exception 'Solo un administrador de la empresa puede importar';
  end if;

  if p_filas is null or jsonb_typeof(p_filas) <> 'array' then
    raise exception 'El archivo no tiene filas';
  end if;

  if jsonb_array_length(p_filas) > 1000 then
    raise exception 'El archivo supera las 1000 filas';
  end if;

  for v_fila in
    select value from jsonb_array_elements(p_filas)
  loop
    v_nombre := btrim(coalesce(v_fila->>'nombre', ''));
    v_email := regexp_replace(lower(btrim(coalesce(v_fila->>'correo', ''))), '[[:space:]]', '', 'g');
    v_area := btrim(coalesce(v_fila->>'area', ''));

    while left(v_email, 7) = 'mailto:' loop
      v_email := substr(v_email, 8);
    end loop;

    if v_nombre = ''
       or length(v_nombre) > 200
       or v_nombre ~ '^[=+\-@]'
       or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
       or length(v_email) > 320
       or length(v_area) > 120
       or (v_area <> '' and v_area ~ '^[=+\-@]')
    then
      v_errores := v_errores + 1;
      continue;
    end if;

    if v_area = '' then
      v_area := 'General';
    end if;

    if exists (
      select 1
      from public.empleados e
      where e.organizacion_id = v_org
        and regexp_replace(lower(e.email), '[[:space:]]', '', 'g') = v_email
    ) then
      v_omitidas := v_omitidas + 1;
      continue;
    end if;

    begin
      insert into public.empleados (
        organizacion_id, nombre, email, departamento, estado, origen
      ) values (
        v_org, v_nombre, v_email, v_area, 'activo', 'csv'
      );
      v_cargadas := v_cargadas + 1;
    exception
      when unique_violation then
        v_omitidas := v_omitidas + 1;
      when sqlstate 'SG001' then
        v_sin_lugar := v_sin_lugar + 1;
      when sqlstate 'SG003' then
        v_sin_aprobar := v_sin_aprobar + 1;
    end;
  end loop;

  return jsonb_build_object(
    'cargadas', v_cargadas,
    'omitidas', v_omitidas,
    'errores', v_errores,
    'sin_lugar', v_sin_lugar,
    'sin_aprobar', v_sin_aprobar
  );
end;
$$;

-- El correo se vuelve a mirar justo antes de mandarlo: si se quitó la aprobación, no sale. Además hay un tope por organización cada 24 horas,
-- que alcanza para tres campañas a todo el equipo: sin eso, una sola podía gastar los correos del día de todas.

create or replace function public.phishguard_tomar_envio(p_campana uuid)
returns table (evento_id uuid, token text, correo text)
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_org uuid;
  v_tope integer;
  v_envio record;
begin
  select c.organizacion_id into v_org from public.campanas c where c.id = p_campana;
  if v_org is null then
    return;
  end if;

  perform pg_advisory_xact_lock(hashtext('phishguard_envios:' || v_org::text));

  loop
    select ev.id, ev.token_unico, btrim(e.email) as email into v_envio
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
    for update of ev skip locked;

    if not found then
      return;
    end if;

    exit when public.phishguard_correo_aprobado(v_org, v_envio.email);

    update public.eventos_simulacion ev
       set envio_error = 'Su correo no está aprobado para la empresa.'
      from public.empleados e
     where ev.campana_id = p_campana
       and e.id = ev.empleado_id
       and not ev.mail_enviado
       and ev.envio_error is null
       and not public.phishguard_correo_aprobado(v_org, btrim(e.email));
  end loop;

  v_tope := greatest(50, 3 * coalesce(public.phishguard_limite_personas(v_org), 0));
  if not public.limite_pasar('phishguard-envios:' || v_org::text, v_tope, 86400) then
    raise exception using
      errcode = 'SG004',
      message = format('Tu empresa llegó al máximo de %s correos por día. Los que faltan se pueden mandar mañana.', v_tope);
  end if;

  update public.eventos_simulacion ev set envio_tomado_en = now() where ev.id = v_envio.id;

  return query select v_envio.id, v_envio.token_unico, v_envio.email;
end;
$$;

-- Lo que el servidor de correo no llegó a mandar vuelve a la cola y no cuenta para el tope: un corte no deja a nadie sin mandar por un día.

create or replace function public.phishguard_soltar_envios(p_eventos uuid[])
returns void
language sql
security definer
set search_path to ''
as $$
  with sueltos as (
    update public.eventos_simulacion ev
       set envio_tomado_en = null
      from public.campanas c
     where ev.id = any (p_eventos)
       and not ev.mail_enviado
       and c.id = ev.campana_id
    returning 'phishguard-envios:' || c.organizacion_id::text as clave
  ),
  anotados as (
    select l.ctid as fila, s.cuantos, row_number() over (partition by l.clave order by l.creado_en desc) as orden
    from (select clave, count(*) as cuantos from sueltos group by clave) s
    join public.limites_uso l on l.clave = s.clave
  )
  delete from public.limites_uso l
  using anotados a
  where l.ctid = a.fila
    and a.orden <= a.cuantos;
$$;

-- Para el equipo, desde el SQL Editor. La organización se busca por el correo de quien la administra:
--   select phishguard_aprobar_correos('ana@empresa.com.ar', 'empresa.com.ar', 'juan@gmail.com');
--   select phishguard_quitar_correos('ana@empresa.com.ar', 'juan@gmail.com');

create or replace function public.phishguard_aprobados_de(p_administra text)
returns table (id uuid, resumen jsonb)
language sql
stable
security definer
set search_path to ''
as $$
  select
    o.id,
    jsonb_build_object(
      'organizacion', o.nombre_empresa,
      'dominios', o.dominios_aprobados,
      'correos', o.correos_aprobados,
      'personas_sin_aprobar', (
        select count(*)
        from public.empleados e
        where e.organizacion_id = o.id
          and e.estado = 'activo'
          and not public.phishguard_correo_aprobado(o.id, btrim(e.email))
      )
    )
  from public.usuarios_admin ua
  join auth.users u on u.id = ua.auth_user_id
  join public.organizaciones o on o.id = ua.organizacion_id
  where lower(u.email) = lower(btrim(p_administra));
$$;

create or replace function public.phishguard_aprobar_correos(p_administra text, variadic p_aprobar text[])
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_org uuid := (select a.id from public.phishguard_aprobados_de(p_administra) a);
  v_dominios text[] := '{}';
  v_correos text[] := '{}';
  v_valor text;
begin
  if v_org is null then
    raise exception 'Nadie con ese correo administra una organización. Primero habilitala con phishguard_habilitar_piloto.';
  end if;

  foreach v_valor in array p_aprobar loop
    v_valor := lower(regexp_replace(coalesce(v_valor, ''), '[[:space:]]', '', 'g'));
    if v_valor ~ '^[^@]+@[^@]+\.[^@]+$' then
      v_correos := v_correos || v_valor;
    elsif public.phishguard_dominios_aprobables(array[ltrim(v_valor, '@')]) then
      v_dominios := v_dominios || ltrim(v_valor, '@');
    else
      raise exception '«%» no se puede aprobar: tiene que ser el dominio propio de la organización, como empresa.com.ar, o la dirección completa de una persona.', v_valor;
    end if;
  end loop;

  update public.organizaciones o
     set dominios_aprobados = array(select distinct d from unnest(o.dominios_aprobados || v_dominios) d order by d),
         correos_aprobados = array(select distinct c from unnest(o.correos_aprobados || v_correos) c order by c)
   where o.id = v_org;

  return (select a.resumen from public.phishguard_aprobados_de(p_administra) a);
end;
$$;

create or replace function public.phishguard_quitar_correos(p_administra text, variadic p_quitar text[])
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_org uuid := (select a.id from public.phishguard_aprobados_de(p_administra) a);
  v_quitar text[] := array(select ltrim(lower(btrim(q)), '@') from unnest(p_quitar) q);
begin
  if v_org is null then
    raise exception 'Nadie con ese correo administra una organización.';
  end if;

  update public.organizaciones o
     set dominios_aprobados = array(select d from unnest(o.dominios_aprobados) d where d <> all (v_quitar) order by d),
         correos_aprobados = array(select c from unnest(o.correos_aprobados) c where c <> all (v_quitar) order by c)
   where o.id = v_org;

  return (select a.resumen from public.phishguard_aprobados_de(p_administra) a);
end;
$$;

-- Al habilitar un piloto queda aprobada la dirección de quien administra. El dominio no se deduce de su correo: puede ser el de una universidad o
-- el de otra empresa, y aprobarlo dejaría escribirle a todos los que lo usan. Lo decide el equipo, en el mismo paso o después:
--   select phishguard_habilitar_piloto('ana@empresa.com.ar', p_dominio => 'empresa.com.ar');

drop function if exists public.phishguard_habilitar_piloto(text, text, integer, integer);

create or replace function public.phishguard_habilitar_piloto(
  p_correo text,
  p_nombre text default null,
  p_personas integer default 50,
  p_dias integer default 60,
  p_dominio text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_correo text := lower(btrim(coalesce(p_correo, '')));
  v_nombre text := nullif(btrim(coalesce(p_nombre, '')), '');
  v_dominio text := nullif(btrim(coalesce(p_dominio, '')), '');
  v_probable text := split_part(v_correo, '@', 2);
  v_usuario record;
  v_org record;
  v_id uuid;
  v_hasta timestamptz;
  v_aprobados jsonb;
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

  v_aprobados := public.phishguard_aprobar_correos(v_correo, variadic array_remove(array[v_correo, v_dominio], null));

  return jsonb_build_object(
    'organizacion', v_aprobados->'organizacion',
    'personas', p_personas,
    'hasta', to_char(v_hasta at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YYYY'),
    'dominios', v_aprobados->'dominios'
  ) || case
    when v_aprobados->'dominios' <> '[]'::jsonb then '{}'::jsonb
    else jsonb_build_object('falta', format(
      'Todavía no puede cargar a su equipo. Aprobá el dominio de la organización, si lo usa solo ella: select phishguard_aprobar_correos(%L, %L);',
      v_correo,
      case when public.phishguard_dominios_aprobables(array[v_probable]) then v_probable else 'empresa.com.ar' end
    ))
  end;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.phishguard_dominios_aprobables(text[])',
    'public.phishguard_correo_aprobado(uuid, text)',
    'public.phishguard_tomar_envio(uuid)',
    'public.phishguard_soltar_envios(uuid[])',
    'public.phishguard_aprobados_de(text)',
    'public.phishguard_aprobar_correos(text, text[])',
    'public.phishguard_quitar_correos(text, text[])',
    'public.phishguard_habilitar_piloto(text, text, integer, integer, text)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array[
    'public.empleados_correo_aprobado()',
    'public.phishguard_olvidar_correo()'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  execute 'revoke all on function public.phishguard_importar_empleados(jsonb) from public, anon';
  execute 'grant execute on function public.phishguard_importar_empleados(jsonb) to authenticated, service_role';
end;
$$;
