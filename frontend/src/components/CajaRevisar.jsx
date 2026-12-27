import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { vigilarCaja } from '../lib/cajaALaVista.js'
import { ejemploEnMomento } from '../lib/ejemplosEscritos.js'
import { avisoDeCopiado, esTactil, leerCopiado } from '../lib/leerCopiado.js'
import AvisoALaVista from './AvisoALaVista.jsx'
import './CajaRevisar.css'

const TRAZOS = {
  pegar: ['M9 4.5h6a1 1 0 0 1 1 1V7H8V5.5a1 1 0 0 1 1-1Z', 'M8 7H6.5A1.5 1.5 0 0 0 5 8.5v10A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-10A1.5 1.5 0 0 0 17.5 7H16'],
  archivo: ['M7 3.5h7l4 4V20.5H7v-17Z', 'M14 3.5V8h4', 'M12 17v-6M9.5 13.5 12 11l2.5 2.5'],
  qr: ['M4.5 9V6.5a2 2 0 0 1 2-2H9', 'M15 4.5h2.5a2 2 0 0 1 2 2V9', 'M19.5 15v2.5a2 2 0 0 1-2 2H15', 'M9 19.5H6.5a2 2 0 0 1-2-2V15', 'M8 12h8'],
}

const SIN_NADA = 'Pegá o escribí algo para revisarlo.'

function Icono({ nombre }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TRAZOS[nombre].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

function crecer(campo) {
  if (!campo) return
  campo.style.height = 'auto'
  campo.style.height = `${Math.min(campo.scrollHeight, 220)}px`
}

function EjemploEscrito() {
  const [quieto] = useState(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const [transcurrido, setTranscurrido] = useState(0)

  useEffect(() => {
    if (quieto) return undefined
    const inicio = performance.now()
    const reloj = window.setInterval(() => setTranscurrido(performance.now() - inicio), 50)
    return () => window.clearInterval(reloj)
  }, [quieto])

  if (quieto) return null
  return (
    <span className="slw-ejemplo" aria-hidden="true">
      Pegá <span className="slw-ejemplo-texto">{ejemploEnMomento(transcurrido).texto}</span>
    </span>
  )
}

function CajaRevisar({ texto, onTexto, onRevisar, ocupada = false, aviso = '', onAviso, pregunta = '', pista = '', onFocus, children }) {
  const caja = useRef(null)
  const campo = useRef(null)
  const archivos = useRef(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [enfocado, setEnfocado] = useState(false)

  useLayoutEffect(() => vigilarCaja(caja.current), [])

  useEffect(() => {
    crecer(campo.current)
  }, [texto])

  function revisarTexto(crudo) {
    const limpio = crudo.trim()
    if (!limpio) {
      onAviso(SIN_NADA)
      campo.current?.focus()
      return
    }
    onRevisar({ texto: limpio, archivo: null })
  }

  function revisarArchivo(archivo) {
    if (archivo) onRevisar({ texto: '', archivo })
  }

  async function pegar() {
    const { texto: copiado, leido } = await leerCopiado()
    if (!copiado.trim()) {
      onAviso(avisoDeCopiado({ leido, tactil: esTactil() }))
      if (!leido) campo.current?.focus()
      return
    }
    onTexto(copiado.trim())
    revisarTexto(copiado)
  }

  function soltar(evento) {
    evento.preventDefault()
    setArrastrando(false)
    const archivo = evento.dataTransfer?.files?.[0]
    if (archivo) {
      revisarArchivo(archivo)
      return
    }
    const soltado = evento.dataTransfer?.getData('text')
    if (soltado?.trim()) onTexto(soltado.trim())
  }

  return (
    <form
      className={arrastrando ? 'slw-buscador slw-buscador-arrastrando' : 'slw-buscador'}
      onSubmit={(evento) => {
        evento.preventDefault()
        revisarTexto(texto)
      }}
      onFocus={onFocus}
      onDragOver={(evento) => {
        evento.preventDefault()
        setArrastrando(true)
      }}
      onDragLeave={() => setArrastrando(false)}
      onDrop={soltar}
    >
      <label className={pregunta ? 'slw-pregunta' : 'visualmente-oculto'} htmlFor="slw-entrada">
        {pregunta || 'Lo que te llegó'}
      </label>
      <div className="slw-caja" ref={caja}>
        <div className="slw-barra-busqueda">
          <textarea
            id="slw-entrada"
            ref={campo}
            value={texto}
            rows={1}
            onChange={(evento) => {
              onTexto(evento.target.value)
              if (aviso) onAviso('')
            }}
            onKeyDown={(evento) => {
              if (evento.key === 'Enter' && !evento.shiftKey) {
                evento.preventDefault()
                revisarTexto(texto)
              }
            }}
            onFocus={() => setEnfocado(true)}
            onBlur={() => setEnfocado(false)}
            placeholder="Pegá un enlace, un mensaje o un correo…"
            autoComplete="off"
            spellCheck="false"
            disabled={ocupada}
          />
          {!texto && !enfocado && !ocupada ? <EjemploEscrito /> : null}
          <button type="submit" className="slw-boton" disabled={ocupada}>
            {ocupada ? 'Revisando…' : 'Revisar'}
          </button>
        </div>
        <div className="slw-herramientas-barra">
          <div className="slw-opciones" role="group" aria-label="Otras formas de revisar">
            <button type="button" onClick={pegar} disabled={ocupada}>
              <Icono nombre="pegar" />
              Pegar lo copiado
            </button>
            <button type="button" onClick={() => archivos.current?.click()} disabled={ocupada}>
              <Icono nombre="archivo" />
              Subir un archivo
            </button>
            <Link to="/revisar/qr">
              <Icono nombre="qr" />
              Foto de un QR
            </Link>
          </div>
          {pista ? (
            <p className="slw-detectado" aria-live="polite">
              {pista}
            </p>
          ) : null}
        </div>
      </div>
      <input
        ref={archivos}
        className="slw-archivo"
        type="file"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(evento) => {
          const elegido = evento.target.files?.[0]
          evento.target.value = ''
          revisarArchivo(elegido)
        }}
      />
      {children}
      {aviso ? (
        <AvisoALaVista className="slw-aviso">{aviso}</AvisoALaVista>
      ) : null}
    </form>
  )
}

export default CajaRevisar
