import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const CARGANDO = { cargando: true, fallo: false, organizacion: null, empleados: [], eventos: [], campanas: [] }

function lista(valor) {
  return Array.isArray(valor) ? valor : []
}

export function useTablero() {
  const [estado, setEstado] = useState(CARGANDO)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let activo = true
    supabase.rpc('phishguard_tablero').then(
      ({ data, error }) => {
        if (!activo) return
        setEstado({
          cargando: false,
          fallo: Boolean(error),
          organizacion: data?.organizacion ?? null,
          empleados: lista(data?.empleados),
          eventos: lista(data?.eventos),
          campanas: lista(data?.campanas),
        })
      },
      () => {
        if (activo) setEstado({ ...CARGANDO, cargando: false, fallo: true })
      },
    )
    return () => {
      activo = false
    }
  }, [intento])

  const reintentar = useCallback(() => {
    setEstado(CARGANDO)
    setIntento((valor) => valor + 1)
  }, [])

  return { ...estado, reintentar }
}
