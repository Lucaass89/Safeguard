import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { codigosDeArchivo, codigosDelCuadro, congelar, nuevoLienzo } from './capturaQr.js'
import { prepararLector } from './lectorQr.js'
import { puntoEnLaImagen } from './recorteQr.js'

const CONFIRMAR_MS = 1500
const INTERVALO_MS = 120
const FOCO_MS = 3000
const YA_USADA = 'sg-camara-qr'
const SE_CORTO = 'La cámara se cortó. Tocá «Usar la cámara» para abrirla de nuevo.'
const SIN_EXTRAS = { linterna: false, zoom: false, enfoque: false }

const ERRORES = {
  NotAllowedError: 'No se pudo usar la cámara. Dale permiso a SafeGuard y probá de nuevo.',
  NotFoundError: 'No encontramos una cámara en este dispositivo.',
  NotReadableError: 'Otra app está usando la cámara. Cerrala y probá de nuevo.',
}

export function hayCamara() {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
}

export function camaraYaUsada() {
  try {
    return localStorage.getItem(YA_USADA) === '1'
  } catch {
    return false
  }
}

function recordarCamara(uso) {
  try {
    if (uso) localStorage.setItem(YA_USADA, '1')
    else localStorage.removeItem(YA_USADA)
  } catch {
    void 0
  }
}

function soltar(stream) {
  stream?.getTracks().forEach((pista) => pista.stop())
}

async function aplicar(pista, ajuste) {
  try {
    await pista.applyConstraints({ advanced: [ajuste] })
    return true
  } catch {
    return false
  }
}

async function mejorarPista(pista) {
  const capacidades = pista.getCapabilities?.() ?? {}
  const continuos = ['focusMode', 'exposureMode', 'whiteBalanceMode'].filter((modo) => Array.isArray(capacidades[modo]) && capacidades[modo].includes('continuous'))
  for (const modo of continuos) await aplicar(pista, { [modo]: 'continuous' })
  const modos = Array.isArray(capacidades.focusMode) ? capacidades.focusMode : []
  return {
    linterna: capacidades.torch === true,
    zoom: capacidades.zoom && capacidades.zoom.max > capacidades.zoom.min ? capacidades.zoom : null,
    enfoque: modos.includes('single-shot') || modos.includes('manual') || 'pointsOfInterest' in (pista.getSettings?.() ?? {}),
  }
}

export function useEscaner({ alEncontrar }) {
  const video = useRef(null)
  const pistas = useRef({ stream: null, activa: false, turno: 0, enPausa: false, cuadro: 0, lienzo: null, ultimo: 0, intento: 0, candidato: null, zoom: null, foco: 0 })
  const avisar = useRef(alEncontrar)
  const [fase, setFase] = useState('apagada')
  const [visto, setVisto] = useState(null)
  const [extras, setExtras] = useState(SIN_EXTRAS)
  const [linterna, setLinterna] = useState(false)
  const [acercado, setAcercado] = useState(false)
  const [foco, setFoco] = useState(null)
  const [error, setError] = useState('')
  const [sinLector, setSinLector] = useState(typeof WebAssembly === 'undefined')

  const pistaDeVideo = () => pistas.current.stream?.getVideoTracks()[0]

  function apagar() {
    const estado = pistas.current
    estado.turno += 1
    estado.activa = false
    estado.enPausa = false
    estado.candidato = null
    cancelAnimationFrame(estado.cuadro)
    soltar(estado.stream)
    estado.stream = null
    if (video.current) video.current.srcObject = null
  }

  function detener() {
    apagar()
    setFase('apagada')
    setVisto(null)
    setExtras(SIN_EXTRAS)
    setLinterna(false)
    setAcercado(false)
    setFoco(null)
  }

  function pausar() {
    detener()
    pistas.current.enPausa = true
  }

  const alSalir = useEffectEvent(() => {
    clearTimeout(pistas.current.foco)
    apagar()
  })

  const alCambiarVista = useEffectEvent(() => {
    const { activa, enPausa } = pistas.current
    if (document.visibilityState === 'hidden') {
      if (activa) pausar()
    } else if (enPausa) {
      iniciar()
    }
  })

  useEffect(() => {
    avisar.current = alEncontrar
  })

  useEffect(() => {
    prepararLector().catch(() => setSinLector(true))
    const alCambiar = () => alCambiarVista()
    document.addEventListener('visibilitychange', alCambiar)
    return () => {
      document.removeEventListener('visibilitychange', alCambiar)
      alSalir()
    }
  }, [])

  function confirmar(codigos) {
    const estado = pistas.current
    const ahora = performance.now()
    const previo = estado.candidato
    if (previo && ahora - previo.momento < CONFIRMAR_MS && codigos.some(({ texto }) => previo.codigos.has(texto))) {
      for (const codigo of codigos) previo.codigos.set(codigo.texto, codigo)
      return [...previo.codigos.values()]
    }
    estado.candidato = { codigos: new Map(codigos.map((codigo) => [codigo.texto, codigo])), momento: ahora }
    return null
  }

  async function mirar(ahora = performance.now()) {
    const estado = pistas.current
    if (!estado.activa) return
    const { turno } = estado
    const seguir = () => {
      estado.cuadro = requestAnimationFrame(mirar)
    }
    const actual = video.current
    if (!actual || actual.readyState < 2 || ahora - estado.ultimo < INTERVALO_MS) {
      seguir()
      return
    }
    estado.ultimo = ahora
    estado.lienzo ??= nuevoLienzo(1, 1)
    const modo = estado.intento % 2 === 0 ? 'ajustado' : 'completo'
    estado.intento += 1
    const codigos = await codigosDelCuadro(actual, estado.lienzo, modo)
    if (estado.turno !== turno) return

    if (codigos.length) {
      setVisto({ lugar: codigos[0].lugar, ancho: actual.videoWidth, alto: actual.videoHeight })
      const seguros = confirmar(codigos)
      if (seguros) {
        const enElCuadro = await codigosDelCuadro(actual, estado.lienzo, 'completo')
        if (estado.turno !== turno) return
        const todos = new Map([...seguros, ...enElCuadro].map((codigo) => [codigo.texto, codigo]))
        const captura = congelar(actual, [...todos.values()])
        navigator.vibrate?.(40)
        detener()
        avisar.current(captura)
        return
      }
    } else if (estado.candidato && performance.now() - estado.candidato.momento > CONFIRMAR_MS) {
      estado.candidato = null
      setVisto(null)
    }
    seguir()
  }

  async function iniciar() {
    const estado = pistas.current
    detener()
    const { turno } = estado
    const vigente = () => estado.turno === turno
    setError('')
    setFase('abriendo')
    try {
      await prepararLector()
    } catch {
      setSinLector(true)
      if (vigente()) setFase('apagada')
      return
    }
    if (!vigente()) return
    let stream = null
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      })
      if (!vigente() || !video.current) {
        soltar(stream)
        return
      }
      estado.stream = stream
      const pista = stream.getVideoTracks()[0]
      const capacidades = pista ? await mejorarPista(pista) : SIN_EXTRAS
      if (!vigente()) return
      video.current.srcObject = stream
      await video.current.play()
      if (!vigente()) return
      Object.assign(estado, { activa: true, ultimo: 0, intento: 0, candidato: null, zoom: capacidades.zoom || null })
      pista?.addEventListener('ended', () => {
        if (!vigente()) return
        detener()
        setError(SE_CORTO)
      })
      recordarCamara(true)
      setExtras({ ...capacidades, zoom: Boolean(capacidades.zoom) })
      setFase('mirando')
      mirar()
      if (document.visibilityState === 'hidden') pausar()
    } catch (fallo) {
      if (!vigente()) {
        soltar(stream)
        return
      }
      detener()
      if (fallo?.name === 'NotAllowedError') recordarCamara(false)
      setError(ERRORES[fallo?.name] ?? 'No se pudo abrir la cámara. Probá de nuevo.')
    }
  }

  async function enfocar(evento) {
    const pista = pistaDeVideo()
    const actual = video.current
    if (!pista || !actual?.videoWidth || !extras.enfoque) return
    const caja = actual.getBoundingClientRect()
    const tocado = { x: evento.clientX - caja.left, y: evento.clientY - caja.top }
    const punto = puntoEnLaImagen(tocado, { ancho: actual.videoWidth, alto: actual.videoHeight }, { ancho: caja.width, alto: caja.height })
    setFoco({ ...tocado, id: performance.now() })
    const modos = pista.getCapabilities?.().focusMode ?? []
    const unaVez = modos.includes('single-shot') ? { focusMode: 'single-shot' } : {}
    if (!(await aplicar(pista, { pointsOfInterest: [punto], ...unaVez })) && unaVez.focusMode) await aplicar(pista, unaVez)
    clearTimeout(pistas.current.foco)
    pistas.current.foco = setTimeout(() => {
      setFoco(null)
      if (modos.includes('continuous') && pistaDeVideo() === pista) aplicar(pista, { focusMode: 'continuous' })
    }, FOCO_MS)
  }

  async function alternarLinterna() {
    const pista = pistaDeVideo()
    if (pista) setLinterna((await aplicar(pista, { torch: !linterna })) && !linterna)
  }

  async function alternarZoom() {
    const pista = pistaDeVideo()
    const { zoom } = pistas.current
    if (!pista || !zoom) return
    const valor = acercado ? zoom.min : Math.min(zoom.max, Math.max(zoom.min, 2))
    setAcercado((await aplicar(pista, { zoom: valor })) && !acercado)
  }

  async function leerImagen(archivo) {
    if (!archivo) return
    detener()
    const { turno } = pistas.current
    setError('')
    setFase('leyendo')
    const leida = await codigosDeArchivo(archivo).catch(() => null)
    if (pistas.current.turno !== turno) return
    setFase('apagada')
    if (!leida) setError('No se pudo leer la imagen. Probá con otra.')
    else if (!leida.codigos.length) setError('No encontramos un QR en esa imagen. Probá con una captura más nítida o más cerca del código.')
    else avisar.current(leida)
  }

  return { video, fase, visto, extras, linterna, acercado, foco, error, sinLector, setError, iniciar, detener, enfocar, alternarLinterna, alternarZoom, leerImagen }
}
