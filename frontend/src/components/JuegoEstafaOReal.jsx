import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { ChatText } from '@phosphor-icons/react/dist/csr/ChatText'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { Fire } from '@phosphor-icons/react/dist/csr/Fire'
import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck'
import { WarningOctagon } from '@phosphor-icons/react/dist/csr/WarningOctagon'
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo'
import { useEffect, useId, useRef, useState } from 'react'
import {
  dibujoDelMensaje,
  elegirMensaje,
  fraseDelResultado,
  marcarVisto,
  MENSAJES,
  safelinkDelMensaje,
} from '../lib/estafaOReal.js'
import { animoDeRespuesta } from '../lib/animoFaro.js'
import { mostrarEntero } from '../lib/irAlLugar.js'
import { guardarRacha, leerRacha, siguienteRacha, textoRacha } from '../lib/racha.js'
import { Mensaje, Notas } from './CarruselEstafas.jsx'
import ChipEstado, { Chip } from './ChipEstado.jsx'
import FaroPersonaje from './FaroPersonaje.jsx'
import './JuegoEstafaOReal.css'

const LLEGO = {
  email: { texto: 'Te llegó un correo', icono: EnvelopeSimple },
  whatsapp: { texto: 'Te llegó un WhatsApp', icono: WhatsappLogo },
  sms: { texto: 'Te llegó un SMS', icono: ChatText },
}

const MAXIMO_PUNTOS = 12

function quieto() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function CaraFaro({ animo, tono }) {
  return (
    <span className={`eor-faro eor-faro-${tono}`} aria-hidden="true">
      <FaroPersonaje cara animo={animo} />
    </span>
  )
}

function JuegoEstafaOReal() {
  const id = useId()
  const [mensaje, setMensaje] = useState(() => elegirMensaje())
  const [acerto, setAcerto] = useState(null)
  const [jugadas, setJugadas] = useState([])
  const [racha, setRacha] = useState(() => leerRacha())
  const [foco, setFoco] = useState(null)
  const caja = useRef(null)
  const resultado = useRef(null)
  const primerBoton = useRef(null)
  const respondio = acerto !== null
  const { ejemplo, marcado } = dibujoDelMensaje(mensaje, respondio)
  const safelink = respondio ? safelinkDelMensaje(mensaje) : null
  const llego = LLEGO[mensaje.canal] ?? LLEGO.email
  const IconoCanal = llego.icono
  const aciertos = jugadas.filter(Boolean).length
  const rachaTexto = textoRacha(racha)

  useEffect(() => {
    const suave = quieto() ? 'auto' : 'smooth'
    if (foco === 'resultado' && resultado.current) {
      resultado.current.focus({ preventScroll: true })
      mostrarEntero(resultado.current.parentElement, window, suave)
    }
    if (foco === 'pregunta' && primerBoton.current) {
      primerBoton.current.focus({ preventScroll: true })
      if (caja.current && caja.current.getBoundingClientRect().top < 0) {
        caja.current.scrollIntoView({ block: 'start', behavior: suave })
      }
    }
  }, [foco, mensaje.id])

  function responder(dijoEstafa) {
    if (respondio) return
    const bien = dijoEstafa === mensaje.estafa
    const nueva = siguienteRacha(racha, bien)
    setRacha(nueva)
    guardarRacha(nueva)
    setJugadas((anteriores) => [...anteriores, bien])
    setAcerto(bien)
    setFoco('resultado')
    marcarVisto(mensaje.id)
  }

  function otro() {
    setMensaje(elegirMensaje(undefined, mensaje.id))
    setAcerto(null)
    setFoco('pregunta')
  }

  const clases = ['eor', respondio ? 'eor-respondido' : '', respondio ? (mensaje.estafa ? 'eor-estafa' : 'eor-real') : '']
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={caja} className={clases}>
      <figure className="eor-escenario">
        <figcaption className="eor-canal">
          <IconoCanal weight="duotone" aria-hidden="true" />
          {llego.texto}
        </figcaption>
        <div key={mensaje.id} className="carrusel eor-dibujo">
          <Mensaje ejemplo={ejemplo} marcas={marcado} />
          {respondio ? <Notas notas={marcado.notas} /> : null}
        </div>
      </figure>

      <div className="eor-panel">
        <div className="eor-marcador">
          <p className="eor-puntos">
            {jugadas.length > 0 ? (
              <>
                Acertaste <strong>{aciertos}</strong> de <strong>{jugadas.length}</strong>
              </>
            ) : (
              `${MENSAJES.length} mensajes para practicar`
            )}
          </p>
          {jugadas.length > 0 ? (
            <span className="eor-jugadas" aria-hidden="true">
              {jugadas.slice(-MAXIMO_PUNTOS).map((bien, indice) => (
                <i key={indice} className={bien ? 'eor-jugada eor-jugada-bien' : 'eor-jugada'} />
              ))}
            </span>
          ) : null}
          {rachaTexto ? (
            <p key={racha.racha} className={racha.racha > 0 ? 'eor-racha eor-racha-viva' : 'eor-racha'}>
              <Fire weight="duotone" aria-hidden="true" />
              {rachaTexto}
            </p>
          ) : null}
        </div>

        {respondio ? (
          <div className="eor-resultado">
            <div className="eor-resultado-cabeza">
              <CaraFaro animo={animoDeRespuesta(true, acerto)} tono={mensaje.estafa ? 'rojo' : 'verde'} />
              <Chip tono={acerto ? 'verde' : 'amarillo'} icono={acerto ? 'bien' : 'alerta'}>
                {acerto ? 'Acertaste' : 'Esta vez no'}
              </Chip>
            </div>
            <h3 ref={resultado} tabIndex={-1} className="eor-frase">
              {fraseDelResultado(mensaje.estafa, acerto)}
            </h3>
            <p className="eor-leccion-titulo">{mensaje.leccion.titulo}</p>
            <p className="eor-leccion">{mensaje.leccion.cuerpo}</p>
            {safelink ? (
              <div className="eor-safelink">
                <p className="eor-safelink-eti">Si pegás el enlace en SafeLink</p>
                <p className="eor-safelink-cabeza">
                  <ChipEstado nivel={safelink.clave} />
                  <span className="eor-enlace">{safelink.enlace}</span>
                </p>
                <p className="eor-safelink-motivo">{safelink.motivo}</p>
              </div>
            ) : null}
            <div className="eor-acciones">
              <button type="button" className="sg-boton" onClick={otro}>
                Otro mensaje
                <ArrowRight weight="bold" aria-hidden="true" />
              </button>
              <a className="sg-enlace" href="#revisar">
                Revisá algo que te llegó
              </a>
            </div>
          </div>
        ) : (
          <div className="eor-pregunta">
            <div className="eor-anfitrion">
              <CaraFaro animo={animoDeRespuesta(false, false)} tono="neutro" />
              <div>
                <h3 id={`${id}-pregunta`}>¿Qué te parece?</h3>
                <p>Fijate quién lo manda, qué te pide y a dónde te lleva.</p>
              </div>
            </div>
            <div className="eor-botones" role="group" aria-labelledby={`${id}-pregunta`}>
              <button
                ref={primerBoton}
                type="button"
                className="eor-boton eor-boton-estafa"
                onClick={() => responder(true)}
              >
                <WarningOctagon weight="duotone" aria-hidden="true" />
                Es estafa
              </button>
              <button type="button" className="eor-boton eor-boton-real" onClick={() => responder(false)}>
                <ShieldCheck weight="duotone" aria-hidden="true" />
                Es real
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default JuegoEstafaOReal
