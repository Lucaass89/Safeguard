import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { pedirFoto } from './capturaSitio.js'
import { consultarPeorAmenaza } from './enriquecer.js'
import { avisoDeCambio, direccionParaFoto, dominioDeLaFoto, resultadoConFoto } from './fichaSitio.js'
import { useSesion } from './useSesion.js'

async function amenazaNueva(resultado, foto) {
  const dominio = dominioDeLaFoto(foto)
  if (!resultado.revision || !dominio || dominio === (resultado.dominioDestino ?? resultado.dominio)) return null
  return consultarPeorAmenaza([dominio]).then(
    ({ amenaza }) => amenaza,
    () => null,
  )
}

export function useFotoDelSitio(inicial, { alSubir } = {}) {
  const { sesion, cargando } = useSesion()
  const direccion = direccionParaFoto(inicial)
  const sola = Boolean(direccion && inicial.revision && !inicial.contenido)
  const [resultado, setResultado] = useState(inicial)
  const [estado, setEstado] = useState({ fase: sola ? 'pidiendo' : 'quieta', foto: null, fallo: null })
  const [aviso, setAviso] = useState('')
  const vigente = useRef(true)

  async function pedir() {
    setEstado({ fase: 'pidiendo', foto: null, fallo: null })
    const foto = await pedirFoto(direccion, { ficha: sesion?.access_token })
    const amenaza = foto.fallo ? null : await amenazaNueva(resultado, foto)
    if (!vigente.current) return
    if (foto.fallo) {
      setEstado({ fase: 'fallo', foto: null, fallo: foto.fallo })
      return
    }
    const cambio = resultadoConFoto(resultado, foto, amenaza)
    setEstado({ fase: 'lista', foto, fallo: null })
    setResultado(cambio.resultado)
    if (!cambio.subio) return
    setAviso(avisoDeCambio(resultado, cambio.resultado))
    alSubir?.(cambio.resultado)
  }

  const empezar = useEffectEvent(() => pedir())
  const listo = sola && !cargando

  useEffect(() => {
    vigente.current = true
    const espera = listo ? window.setTimeout(() => empezar(), 0) : null
    return () => {
      vigente.current = false
      window.clearTimeout(espera)
    }
  }, [listo])

  return { ...estado, aviso, direccion, resultado, pedir, sinCuenta: !sesion && !cargando }
}
