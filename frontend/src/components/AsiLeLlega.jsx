import { useState } from 'react'
import { ArrowBendUpLeft } from '@phosphor-icons/react/dist/csr/ArrowBendUpLeft'
import { Camera } from '@phosphor-icons/react/dist/csr/Camera'
import { CaretLeft } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { DotsThreeVertical } from '@phosphor-icons/react/dist/csr/DotsThreeVertical'
import { Microphone } from '@phosphor-icons/react/dist/csr/Microphone'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { Star } from '@phosphor-icons/react/dist/csr/Star'
import { User } from '@phosphor-icons/react/dist/csr/User'
import Celular from './Celular.jsx'
import {
  asuntoDelCorreo,
  enlaceDeMuestra,
  partesDelMensaje,
  PIE_DEL_CORREO,
  remitenteDelCorreo,
  textoDeLasPartes,
} from '../lib/asiLeLlega.js'
import './AsiLeLlega.css'

const HORA = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
const NUMERO = '+54 9 11 •••• ••••'

function Partes({ partes }) {
  return partes.map((parte, indice) => {
    if (parte.tipo === 'boton') {
      return (
        <span key={indice} className="all-boton">
          {parte.texto}
        </span>
      )
    }
    if (parte.tipo === 'enlace') {
      return (
        <span key={indice} className="all-enlace">
          {parte.texto}
        </span>
      )
    }
    return <span key={indice}>{parte.texto}</span>
  })
}

function Correo({ plantilla, partes, hora }) {
  const remitente = remitenteDelCorreo(plantilla)
  return (
    <div className="all-correo" aria-hidden="true">
      <div className="all-correo-barra">
        <span className="all-correo-luces">
          <i />
          <i />
          <i />
        </span>
        <span>Recibidos</span>
      </div>
      {plantilla ? (
        <div className="all-correo-hoja" key={plantilla.id ?? 'correo'}>
          <p className="all-correo-asunto">{asuntoDelCorreo(plantilla)}</p>
          <div className="all-correo-de">
            <span className="all-correo-avatar">{remitente.slice(0, 1).toUpperCase()}</span>
            <span className="all-correo-quien">
              <strong>{remitente}</strong>
              <small>para mí</small>
            </span>
            <span className="all-correo-hora">{hora}</span>
            <Star className="all-correo-icono" />
            <ArrowBendUpLeft className="all-correo-icono" />
          </div>
          <p className="all-correo-texto">
            <Partes partes={partes} />
          </p>
          <p className="all-correo-pie">{PIE_DEL_CORREO}</p>
        </div>
      ) : (
        <div className="all-correo-hoja all-vacio">
          <span className="all-raya all-raya-titulo" />
          <span className="all-raya" />
          <span className="all-raya all-raya-corta" />
          <p>Elegí un mensaje y lo ves acá, tal cual le llega.</p>
        </div>
      )}
    </div>
  )
}

function Chat({ canal, plantilla, partes, hora }) {
  const esWhatsapp = canal === 'whatsapp'
  return (
    <Celular className={`all-cel all-cel-${esWhatsapp ? 'wa' : 'sms'}`} hora={hora}>
      <div className="all-chat-cabeza">
        <CaretLeft className="all-chat-volver" weight="bold" />
        <span className="all-chat-avatar">
          <User weight="fill" />
        </span>
        <span className="all-chat-quien">
          <strong>{NUMERO}</strong>
          <small>{esWhatsapp ? 'El número que uses' : 'Mensaje de texto'}</small>
        </span>
        {esWhatsapp ? (
          <span className="all-chat-acciones">
            <DotsThreeVertical weight="bold" />
          </span>
        ) : null}
      </div>
      <div className="all-chat-fondo">
        <p className="all-chat-dia">{esWhatsapp ? 'Hoy' : `Hoy ${hora}`}</p>
        {plantilla ? (
          <p className="all-burbuja" key={plantilla.id ?? 'chat'}>
            <Partes partes={partes} />
            <span className="all-burbuja-hora">{hora}</span>
          </p>
        ) : (
          <p className="all-burbuja all-vacio">Elegí un mensaje y lo ves acá, tal cual le llega.</p>
        )}
      </div>
      <div className="all-chat-escribir">
        <Plus />
        <span>{esWhatsapp ? 'Mensaje' : 'Mensaje de texto'}</span>
        {esWhatsapp ? <Camera /> : null}
        <Microphone />
      </div>
    </Celular>
  )
}

function AsiLeLlega({ canal, plantilla, para }) {
  const [hora] = useState(() => HORA.format(new Date()))
  const origen = typeof window === 'undefined' ? '' : window.location.origin
  const partes = plantilla ? partesDelMensaje(plantilla, canal, enlaceDeMuestra(origen)) : []
  const esCorreo = canal === 'email'
  return (
    <figure className="all">
      <figcaption className="all-titulo">
        <span className="all-vivo" aria-hidden="true" />
        <strong>Así le llega</strong> · se actualiza mientras elegís
      </figcaption>
      <div className="all-aparato">
        {esCorreo ? (
          <Correo plantilla={plantilla} partes={partes} hora={hora} />
        ) : (
          <Chat canal={canal} plantilla={plantilla} partes={partes} hora={hora} />
        )}
      </div>
      {plantilla ? (
        <p className="visualmente-oculto">
          {esCorreo
            ? `Correo de ${remitenteDelCorreo(plantilla)} con el asunto «${asuntoDelCorreo(plantilla)}»: ${textoDeLasPartes(partes)}`
            : `Mensaje de ${canal === 'whatsapp' ? 'WhatsApp' : 'texto'}: ${textoDeLasPartes(partes)}`}
        </p>
      ) : null}
      <p className="all-nota">
        {esCorreo
          ? 'Sale solo, con ese nombre y ese asunto. Cada persona recibe su propio enlace.'
          : 'Lo mandás vos desde tu celular. Te pasamos el mensaje de cada persona, con su propio enlace.'}
      </p>
      {para ? (
        <div className="all-para">
          <span className="all-para-rotulo">Para</span>
          {para.caras.length > 0 ? (
            <span className="all-caras" aria-hidden="true">
              {para.caras.map((cara) => (
                <span key={cara.id} className={`all-cara sg-avatar-area sg-tono-area-${cara.tono}`} title={cara.area}>
                  {cara.iniciales}
                </span>
              ))}
              {para.resto > 0 ? <span className="all-cara all-cara-mas">+{para.resto}</span> : null}
            </span>
          ) : null}
          <span className="all-para-texto">{para.frase}</span>
        </div>
      ) : null}
    </figure>
  )
}

export default AsiLeLlega
