import { useCallback, useEffect, useState } from 'react'
import {
  esAdministrador,
  guardarPertenencia,
  leerPertenencia,
  membresiaDe,
  membresiaRecordada,
  recordarMembresia,
  vistaDeMembresia,
} from './membresia.js'
import { supabase } from './supabase.js'
import { useSesion } from './useSesion.js'

export { esAdministrador }

async function consultar(id) {
  const { data, error } = await supabase
    .from('usuarios_admin')
    .select('rol, organizacion_id')
    .eq('auth_user_id', id)
    .maybeSingle()
  if (error) return { id, datos: null, fallo: true }
  guardarPertenencia(id, Boolean(data))
  if (!data || !esAdministrador(data.rol)) return { id, datos: membresiaDe(data), fallo: false }

  const conteo = await supabase
    .from('usuarios_admin')
    .select('id', { count: 'exact', head: true })
    .eq('organizacion_id', data.organizacion_id)
    .ilike('rol', 'admin%')
  return { id, datos: membresiaDe(data, conteo.error ? null : conteo.count), fallo: false }
}

export function useMembresia() {
  const { sesion, cargando: cargandoSesion } = useSesion()
  const id = sesion?.user?.id ?? null
  const [estado, setEstado] = useState(() => membresiaRecordada())
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!id) return undefined
    let activo = true
    consultar(id).then((leida) => {
      recordarMembresia(leida)
      if (activo) setEstado(leida.datos ? leida : (membresiaRecordada(id) ?? leida))
    })
    return () => {
      activo = false
    }
  }, [id, intento])

  const reintentar = useCallback(() => {
    setEstado(null)
    setIntento((valor) => valor + 1)
  }, [])

  return { ...vistaDeMembresia({ id, cargandoSesion, estado, pertenece: leerPertenencia(id) }), reintentar }
}
