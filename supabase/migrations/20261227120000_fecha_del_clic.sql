-- La fecha de una caída es la del momento en que la persona tocó el enlace. Hasta ahora cada paso posterior la corría: quien tocaba el
-- enlace un lunes y terminaba la explicación tres semanas después figuraba en el informe y en la campaña con la fecha de ese último día.

create or replace function public.phishguard_registrar(p_token text, p_evento text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_evento not in ('abrio', 'clic', 'datos', 'capacitacion', 'reconocimiento') then
    raise exception 'Evento inválido';
  end if;

  update public.eventos_simulacion
    set
      pagina_abierta = pagina_abierta or p_evento in ('abrio', 'clic', 'datos'),
      hizo_clic = hizo_clic or p_evento in ('clic', 'datos'),
      ingreso_datos = ingreso_datos or p_evento = 'datos',
      completo_capacitacion = completo_capacitacion or p_evento = 'capacitacion',
      vio_reconocimiento = vio_reconocimiento or p_evento = 'reconocimiento',
      fecha_evento = case when hizo_clic or ingreso_datos then fecha_evento else now() end
  where token_unico = p_token;

  if not found then
    return null;
  end if;

  return public.phishguard_ver_simulacion(p_token);
end;
$$;
