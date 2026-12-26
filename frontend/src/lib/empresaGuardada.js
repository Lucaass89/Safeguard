import { supabase } from './supabase.js'

export async function cargarEmpresaGuardada() {
  const { data: org, error } = await supabase.from('organizaciones').select('*').limit(1).maybeSingle()
  if (error) return { organizacion: null, areas: [], error }
  if (!org) return { organizacion: null, areas: [], error: null }
  const { data: areas, error: falloAreas } = await supabase
    .from('areas_empresa')
    .select('nombre')
    .eq('organizacion_id', org.id)
    .order('nombre')
  return { organizacion: org, areas: areas ?? [], error: falloAreas ?? null }
}

export async function contarActivas(organizacionId) {
  const { count, error } = await supabase
    .from('empleados')
    .select('id', { count: 'exact', head: true })
    .eq('organizacion_id', organizacionId)
    .eq('estado', 'activo')
  return { activas: count ?? 0, error: error ?? null }
}
