-- SafeLink revisa cualquier archivo: suma "archivo" a los origenes de safelink_analisis y a los canales de
-- safelink_errores. Tambien cuenta cuantas vistas previas de sitios pide cada cuenta y cuantas se piden por dia en
-- total, para no pasar el uso mensual del plan de Vercel.

do $$
declare
  v_restriccion record;
begin
  for v_restriccion in
    select conrelid::regclass as tabla, conname
    from pg_constraint
    where contype = 'c'
      and (
        (conrelid = 'public.safelink_analisis'::regclass and pg_get_constraintdef(oid) ilike '%entrada%')
        or (conrelid = 'public.safelink_errores'::regclass and pg_get_constraintdef(oid) ilike '%canal%')
      )
  loop
    execute format('alter table %s drop constraint %I', v_restriccion.tabla, v_restriccion.conname);
  end loop;
end $$;

alter table public.safelink_analisis
  add constraint safelink_analisis_entrada_check
  check (entrada in ('web', 'pdf', 'correo', 'whatsapp', 'qr', 'archivo'));

alter table public.safelink_errores
  add constraint safelink_errores_canal_check
  check (canal in ('enlace', 'whatsapp', 'pdf', 'correo', 'qr', 'archivo'));

create or replace function public.safelink_reportar_error(
  p_dispositivo uuid,
  p_url text,
  p_dominio text,
  p_canal text,
  p_nivel text,
  p_esperado text,
  p_motivos jsonb default '[]'::jsonb,
  p_comentario text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_url text := nullif(left(split_part(split_part(trim(coalesce(p_url, '')), '#', 1), '?', 1), 2048), '');
  v_dominio text := nullif(left(lower(trim(coalesce(p_dominio, ''))), 253), '');
  v_comentario text := nullif(left(trim(coalesce(p_comentario, '')), 500), '');
  v_motivos jsonb := coalesce(p_motivos, '[]'::jsonb);
begin
  if v_uid is null and p_dispositivo is null then
    return false;
  end if;

  if p_canal is null or p_canal not in ('enlace', 'whatsapp', 'pdf', 'correo', 'qr', 'archivo')
    or p_nivel is null or p_nivel not in ('verde', 'amarillo', 'rojo', 'gris')
    or p_esperado is null or p_esperado not in ('legitimo', 'peligroso', 'otro') then
    return false;
  end if;

  if jsonb_typeof(v_motivos) <> 'array' or jsonb_array_length(v_motivos) > 20 then
    return false;
  end if;

  if exists (
    select 1
    from jsonb_array_elements(v_motivos) as motivo
    where jsonb_typeof(motivo) <> 'string' or length(motivo #>> '{}') > 400
  ) then
    return false;
  end if;

  if (
    select count(*)
    from public.safelink_errores
    where creado_en > now() - interval '1 hour'
      and ((v_uid is not null and usuario_id = v_uid) or (p_dispositivo is not null and dispositivo = p_dispositivo))
  ) >= 10 then
    return false;
  end if;

  if (
    select count(*)
    from public.safelink_errores
    where creado_en > now() - interval '1 hour'
  ) >= 500 then
    return false;
  end if;

  insert into public.safelink_errores (
    usuario_id, dispositivo, url, dominio, canal, nivel, esperado, motivos, comentario
  ) values (
    v_uid, p_dispositivo, v_url, v_dominio, p_canal, p_nivel, p_esperado, v_motivos, v_comentario
  );

  return true;
end;
$$;

revoke all on function public.safelink_reportar_error(uuid, text, text, text, text, text, jsonb, text) from public;
grant execute on function public.safelink_reportar_error(uuid, text, text, text, text, text, jsonb, text)
  to anon, authenticated;

create or replace function public.safelink_vista_previa_pasar()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return 'sesion';
  end if;
  if not public.limite_pasar('vista_previa:' || v_uid, 20, 600) then
    return 'limite';
  end if;
  if not public.limite_pasar('vista_previa_dia:' || v_uid, 60, 86400) then
    return 'completo';
  end if;
  if not public.limite_pasar('vista_previa_total', 150, 86400) then
    return 'completo';
  end if;
  return 'ok';
end;
$$;

revoke all on function public.safelink_vista_previa_pasar() from public, anon;
grant execute on function public.safelink_vista_previa_pasar() to authenticated;
