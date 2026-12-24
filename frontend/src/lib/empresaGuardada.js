import { supabase } from './supabase.js'

export async function cargarEmpresaGuardada() {
  const { data: org, error } = await supabase.from('organizaciones').select('*').limit(1).maybeSingle()
  if (error || !org) return { organizacion: null, areas: [] }
  const { data: areas } = await supabase
    .from('areas_empresa')
    .select('nombre')
    .eq('organizacion_id', org.id)
    .order('nombre')
  return { organizacion: org, areas: areas ?? [] }
}

export async function contarActivas(organizacionId) {
  const { count } = await supabase
    .from('empleados')
    .select('id', { count: 'exact', head: true })
    .eq('organizacion_id', organizacionId)
    .eq('estado', 'activo')
  return count ?? 0
}
