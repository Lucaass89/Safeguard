import { Fragment } from 'react'
import { ChatCircleText } from '@phosphor-icons/react/dist/csr/ChatCircleText'
import { Chats } from '@phosphor-icons/react/dist/csr/Chats'
import { DeviceMobile } from '@phosphor-icons/react/dist/csr/DeviceMobile'
import { Eye } from '@phosphor-icons/react/dist/csr/Eye'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { HandPalm } from '@phosphor-icons/react/dist/csr/HandPalm'
import { Lightbulb } from '@phosphor-icons/react/dist/csr/Lightbulb'
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple'
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo'
import { esMensajeDeChat } from '../lib/pistasMensaje.js'
import IconoDuo from './IconoDuo.jsx'
import Logo from './Logo.jsx'
import './LeccionSimulacion.css'

const CANALES = {
  email: { icono: EnvelopeSimple, nombre: 'Correo' },
  whatsapp: { icono: WhatsappLogo, nombre: 'WhatsApp' },
  sms: { icono: ChatCircleText, nombre: 'Mensaje de texto' },
}

const CONSEJOS = [
  {
    icono: HandPalm,
    titulo: 'Pará antes de tocar.',
    texto: 'El apuro es la trampa. Un aviso de verdad te deja tiempo para pensarlo.',
  },
  {
    icono: DeviceMobile,
    titulo: 'Entrá vos, por el camino de siempre.',
    texto: 'Abrí la app o escribí la dirección que ya conocés. No uses el enlace del mensaje.',
  },
  {
    icono: Chats,
    titulo: 'Ante la duda, preguntá por otro medio.',
    texto: 'Llamá o escribile a quien dice mandarlo, a un contacto que ya tengas.',
  },
]

export function VistaDeAdministracion() {
  return (
    <p className="lec-administra" role="note">
      <Eye weight="duotone" aria-hidden="true" />
      <span>
        <strong>Así la ve la persona de tu equipo.</strong> Entraste con tu cuenta de administración: lo que hagas acá
        no cuenta.
      </span>
    </p>
  )
}

export function MarcoLeccion({ variante = 'calma', portada, children }) {
  return (
    <main className={`lec lec-${variante}`}>
      <div className="lec-arriba">
        <div className="lec-cabecera">
          <span className="lec-firma">
            <Logo className="lec-logo" />
            SafeGuard
          </span>
          <span className="sg-chip sg-chip-pg lec-chip">Entrenamiento de PhishGuard</span>
        </div>
        {portada}
      </div>
      {children && <div className="lec-cuerpo">{children}</div>}
    </main>
  )
}

function Trazo() {
  return (
    <svg className="lec-trazo" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
      <path d="M30 8C80 0 160 2 188 14c16 10 6 32-28 39-50 9-120 7-146-3C-4 42 0 20 20 12c10-4 24-6 42-7" />
    </svg>
  )
}

function Tramos({ tramos }) {
  return tramos.map((tramo, indice) => {
    if (!tramo.pista) return <Fragment key={indice}>{tramo.texto}</Fragment>
    if (tramo.pista === 'enlace') {
      return (
        <span key={indice} className="lec-enlace" data-numero={tramo.numero}>
          <LinkSimple weight="bold" aria-hidden="true" />
          {tramo.texto}
        </span>
      )
    }
    return (
      <mark key={indice} className={`lec-marca lec-${tramo.pista}`} data-numero={tramo.numero}>
        {tramo.texto}
      </mark>
    )
  })
}

export function MensajeConPistas({ canal, marcas }) {
  const datos = CANALES[canal] ?? CANALES.email
  const Icono = datos.icono
  const esCorreo = !esMensajeDeChat(canal)
  return (
    <figure className={`lec-mensaje lec-mensaje-${esCorreo ? 'correo' : 'chat'}`}>
      <figcaption className="lec-mensaje-canal">
        <Icono weight="duotone" aria-hidden="true" />
        {datos.nombre}
      </figcaption>
      <div className="lec-papel">
        {marcas.remitente && (
          <p className="lec-de">
            <span className="lec-rotulo">{esCorreo ? 'De' : 'Contacto'}</span>
            <span className="lec-circulo" data-numero={marcas.remitente.numero}>
              <strong>{marcas.remitente.nombre}</strong>
              {marcas.remitente.direccion && <span className="lec-direccion">{marcas.remitente.direccion}</span>}
              <Trazo />
            </span>
          </p>
        )}
        {esCorreo && marcas.asunto.length > 0 && (
          <p className="lec-asunto">
            <span className="lec-rotulo">Asunto</span>
            <span>
              <Tramos tramos={marcas.asunto} />
            </span>
          </p>
        )}
        <p className="lec-texto">
          <Tramos tramos={marcas.cuerpo} />
        </p>
      </div>
    </figure>
  )
}

export function NotasAMano({ notas, titulo }) {
  return (
    <div className="lec-notas">
      <p className="lec-notas-titulo">{titulo}</p>
      <ol>
        {notas.map((nota) => (
          <li key={nota.id}>
            <span className="lec-nota-numero" aria-hidden="true">
              {nota.numero}
            </span>
            <span className="visualmente-oculto">{`${nota.numero}. `}</span>
            {nota.texto}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function PistaDelCaso({ rotulo, titulo, children }) {
  return (
    <section className="sg-tarjeta lec-caso" aria-label={rotulo}>
      <IconoDuo icono={Lightbulb} tono="amarillo" tamano="grande" />
      <div className="lec-caso-texto">
        <p className="lec-caso-rotulo">{rotulo}</p>
        <h2>{titulo}</h2>
        {children}
      </div>
    </section>
  )
}

export function ConsejosProxima() {
  return (
    <section className="lec-consejos" aria-labelledby="lec-consejos-titulo">
      <h2 id="lec-consejos-titulo">Para la próxima</h2>
      <ul>
        {CONSEJOS.map((consejo) => (
          <li key={consejo.titulo} className="sg-tarjeta">
            <IconoDuo icono={consejo.icono} tono="pg" />
            <h3>{consejo.titulo}</h3>
            <p>{consejo.texto}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
