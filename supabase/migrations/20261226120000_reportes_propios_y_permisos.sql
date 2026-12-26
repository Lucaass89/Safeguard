-- "Tus reportes" muestra lo que cada persona manda con "Reportar", que se guarda en safelink_errores. Hasta ahora esa tabla no se podía
-- leer y la pantalla quedaba vacía. Cada cuenta lee solo lo suyo, y el identificador del dispositivo no se devuelve.

drop policy if exists "errores: los mios" on public.safelink_errores;
create policy "errores: los mios" on public.safelink_errores
  for select to authenticated
  using (usuario_id = (select auth.uid()));

grant select (id, usuario_id, url, dominio, canal, nivel, esperado, motivos, comentario, estado, creado_en)
  on public.safelink_errores to authenticated;

-- Ninguna pantalla usa estas dos funciones, y con una cuenta cualquiera dejaban pintar de rojo un dominio para todos o armar una página
-- de SafeGuard con el color que uno quisiera.

revoke all on function public.safelink_reportar(text, text, text) from public, anon, authenticated;
revoke all on function public.safelink_compartir(text, text, text, text, integer) from public, anon, authenticated;

drop policy if exists "compartidos: crear los mios" on public.safelink_compartidos;
revoke insert on public.safelink_compartidos from anon, authenticated;

-- Las plantillas de los dominios reportados las crea la base (phishguard_al_reportar_amenaza). Con esta política, cualquier cuenta podía
-- guardar una con el texto que quisiera y la veían todas las organizaciones.

drop policy if exists tpl_insert_amenaza on public.plantillas_phishing;
