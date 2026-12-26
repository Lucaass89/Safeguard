import { useRef, useState } from 'react'
import { guardarAnalisis, reemplazarAnalisis } from './enriquecer.js'
import { recordarRevision } from './revisionPendiente.js'
import { CANAL_DE, ENTRADA_DE, resumenDe, revisarTipo, tipoRevisado } from './revisarSafeLink.js'
import { useSesion } from './useSesion.js'

export function useRevision({ alGuardar } = {}) {
  const { sesion } = useSesion()
  const [revisando, setRevisando] = useState(null)
  const [resultado, setResultado] = useState(null)
  const [aviso, setAviso] = useState('')
  const guardado = useRef(null)
  const turno = useRef({ numero: 0, ocupado: false })

  function liberar() {
    turno.current = { numero: turno.current.numero + 1, ocupado: false }
    setRevisando(null)
  }

  function anotar(promesa) {
    promesa.then(
      ({ error }) => {
        if (!error) alGuardar?.()
      },
      () => {},
    )
    return promesa
  }

  async function ejecutar(tipo, texto, archivo = null, { desdeQr = false } = {}) {
    if (turno.current.ocupado) return null
    const mio = { numero: turno.current.numero + 1, ocupado: true }
    turno.current = mio
    setAviso('')
    setRevisando(tipo)
    const caso = await revisarTipo(tipo, texto, archivo).catch(() => null)
    if (turno.current !== mio) return null
    liberar()
    if (!caso) {
      setAviso(archivo ? 'No se pudo leer el archivo. Probá de nuevo o con otro.' : 'No se pudo revisar. Probá de nuevo en un momento.')
      return null
    }
    const real = tipoRevisado(tipo, caso)
    const entrada = desdeQr ? 'qr' : ENTRADA_DE[real]
    const propio = entrada === 'whatsapp' ? texto || caso.texto || null : null
    const vaAlHistorial = !desdeQr || tipo === 'enlace'
    guardado.current =
      sesion && vaAlHistorial ? { entrada, texto: propio, promesa: anotar(guardarAnalisis(sesion, caso, entrada, propio)) } : null
    if (!sesion && vaAlHistorial) recordarRevision({ texto, archivo }, { desdeQr })
    const nuevo = {
      id: crypto.randomUUID(),
      caso,
      canal: desdeQr ? 'qr' : CANAL_DE[real],
      subtitulo: real === 'enlace' ? undefined : resumenDe(real, texto, archivo?.name ?? '', caso),
    }
    setResultado(nuevo)
    return nuevo
  }

  function alSubir(caso) {
    if (!sesion || !guardado.current) return
    const { entrada, texto, promesa } = guardado.current
    guardado.current = { entrada, texto, promesa: anotar(reemplazarAnalisis(promesa, sesion, caso, entrada, texto)) }
  }

  function mostrar(caso) {
    liberar()
    guardado.current = null
    if (!caso) recordarRevision()
    setAviso('')
    setResultado(caso)
  }

  return { ejecutar, revisando, resultado, mostrar, alSubir, aviso, setAviso }
}
