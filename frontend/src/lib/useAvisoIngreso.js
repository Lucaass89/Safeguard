import { useEffect } from 'react'
import { avisarIngreso } from './avisoIngreso.js'
import { supabase } from './supabase.js'
import { esAdministrador } from './useMembresia.js'

export function useAvisoIngreso(sesion, rol) {
  const usuarioId = sesion?.user?.id ?? null
  const administra = esAdministrador(rol)

  useEffect(() => {
    if (!usuarioId || !administra) return
    avisarIngreso(supabase, usuarioId)
  }, [usuarioId, administra])
}
