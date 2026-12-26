import { useCallback, useEffect, useRef, useState } from 'react'
import { armarRegistro, combinarFichas, conEvento } from './registroSimulacion.js'
import { pareceAutomatico } from './senalPersona.js'
import { supabase } from './supabase.js'
import { esAdministrador, useMembresia } from './useMembresia.js'
import { useSesion } from './useSesion.js'

const CAIDAS = new Set(['clic', 'datos'])

function avisarCaida(token) {
  supabase.functions.invoke('phishguard-avisar-caida', { body: { token } }).then(
    () => {},
    () => {},
  )
}

export function useSimulacion(token) {
  const { sesion } = useSesion()
  const { cargando, fallo: sinMembresia, pertenece, rol } = useMembresia()
  const [inicial, setInicial] = useState(null)
  const [ficha, setFicha] = useState(null)
  const [error, setError] = useState('')
  const [noCargo, setNoCargo] = useState(false)
  const [intento, setIntento] = useState(0)
  const contado = useRef(false)
  const sinGuardar = useRef(null)

  const listo = !cargando && (!sesion || pertenece !== null || sinMembresia)
  const administra = listo && esAdministrador(rol)
  const automatico = pareceAutomatico(window.navigator)

  useEffect(() => {
    let activo = true
    supabase.rpc('phishguard_ver_simulacion', { p_token: token }).then(({ data, error: fallo }) => {
      if (!activo) return
      setNoCargo(Boolean(fallo))
      setError(fallo || data ? '' : 'Ese enlace no existe o ya no está activo.')
      if (fallo || !data) return
      contado.current = Boolean(data.hizo_clic)
      setInicial(data)
      setFicha(data)
    })
    return () => {
      activo = false
    }
  }, [token, intento])

  const reintentar = useCallback(() => {
    setNoCargo(false)
    setIntento((valor) => valor + 1)
  }, [])

  const guardar = useCallback(
    async (evento, escrito) => {
      const { data, error: fallo } = await supabase.rpc('phishguard_registrar', armarRegistro(token, evento, escrito))
      if (fallo) return false
      setFicha((previa) => combinarFichas(conEvento(previa, evento), data))
      if (CAIDAS.has(evento)) avisarCaida(token)
      return true
    },
    [token],
  )

  const registrar = useCallback(
    async (evento, escrito = '') => {
      if (administra || (automatico && evento !== 'abrio')) {
        setFicha((previa) => conEvento(previa, evento))
        return true
      }
      if (!CAIDAS.has(evento)) {
        const falto = sinGuardar.current
        sinGuardar.current = null
        if (falto && !(await guardar(falto))) sinGuardar.current = falto
        return guardar(evento)
      }
      if (evento === 'clic' && contado.current) return true
      contado.current = true
      setFicha((previa) => conEvento(previa, evento))
      const quedo = await guardar(evento, escrito)
      if (!quedo) {
        if (sinGuardar.current !== 'datos') sinGuardar.current = evento
      } else if (evento === 'datos' || sinGuardar.current === 'clic') {
        sinGuardar.current = null
      }
      return quedo
    },
    [administra, automatico, guardar],
  )

  return { inicial: listo ? inicial : null, ficha, error, noCargo, reintentar, administra, registrar }
}
