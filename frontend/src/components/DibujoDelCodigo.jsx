import { AppWindow } from '@phosphor-icons/react/dist/csr/AppWindow'
import { Code } from '@phosphor-icons/react/dist/csr/Code'
import { DeviceMobile } from '@phosphor-icons/react/dist/csr/DeviceMobile'
import { DownloadSimple } from '@phosphor-icons/react/dist/csr/DownloadSimple'
import { Key } from '@phosphor-icons/react/dist/csr/Key'
import { Laptop } from '@phosphor-icons/react/dist/csr/Laptop'
import { Lock } from '@phosphor-icons/react/dist/csr/Lock'
import { LockOpen } from '@phosphor-icons/react/dist/csr/LockOpen'
import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin'
import { PaperPlaneRight } from '@phosphor-icons/react/dist/csr/PaperPlaneRight'
import { Phone } from '@phosphor-icons/react/dist/csr/Phone'
import { PhoneOutgoing } from '@phosphor-icons/react/dist/csr/PhoneOutgoing'
import { Question } from '@phosphor-icons/react/dist/csr/Question'
import './DibujoDelCodigo.css'

function Wifi({ red, seguridad, abierta }) {
  const Candado = abierta ? LockOpen : Lock
  return (
    <div className="dqr-wifi">
      <svg className="dqr-ondas" viewBox="0 0 120 84" aria-hidden="true">
        <path d="M10 34a72 72 0 0 1 100 0" />
        <path d="M27 51a48 48 0 0 1 66 0" />
        <path d="M44 67a24 24 0 0 1 32 0" />
        <circle cx="60" cy="78" r="5" />
      </svg>
      <p className="dqr-grande">{red}</p>
      <p className={abierta ? 'dqr-etiqueta dqr-etiqueta-tono' : 'dqr-etiqueta'}>
        <Candado weight="bold" aria-hidden="true" />
        {abierta ? 'Sin clave' : `Con clave, ${seguridad}`}
      </p>
    </div>
  )
}

function Pago({ monto, receptor, red, cuenta, que, cripto }) {
  return (
    <div className="dqr-ticket">
      {cuenta ? (
        <>
          <p className="dqr-chico">Para transferir a este {que}</p>
          <p className="dqr-cuenta">{cuenta}</p>
        </>
      ) : (
        <>
          <p className="dqr-chico">Vas a pagar</p>
          <p className={monto ? 'dqr-monto' : 'dqr-monto dqr-monto-libre'}>{monto || 'Lo que vos escribas'}</p>
          <p className="dqr-a">
            {receptor ? (
              <>
                a <strong>{receptor}</strong>
              </>
            ) : (
              'El código no dice a quién'
            )}
          </p>
        </>
      )}
      {red ? <p className="dqr-red">{cripto ? `En ${red}` : `Por ${red}`}</p> : null}
    </div>
  )
}

function Sms({ numero, texto }) {
  return (
    <div className="dqr-sms">
      <p className="dqr-chico">
        Para <strong>{numero}</strong>
      </p>
      <p className="dqr-globo">{texto || 'Un mensaje vacío'}</p>
      <span className="dqr-enviar" aria-hidden="true">
        <PaperPlaneRight weight="fill" />
      </span>
    </div>
  )
}

function Telefono({ numero, desvia }) {
  const Icono = desvia ? PhoneOutgoing : Phone
  return (
    <div className="dqr-telefono">
      <p className="dqr-numero">{numero}</p>
      <span className={desvia ? 'dqr-llamar dqr-llamar-tono' : 'dqr-llamar'} aria-hidden="true">
        <Icono weight="fill" />
      </span>
    </div>
  )
}

function Correo({ para, asunto, texto }) {
  return (
    <dl className="dqr-correo">
      <div>
        <dt>Para</dt>
        <dd>{para}</dd>
      </div>
      <div>
        <dt>Asunto</dt>
        <dd>{asunto || 'Sin asunto'}</dd>
      </div>
      {texto ? <p>{texto}</p> : null}
    </dl>
  )
}

function Contacto({ nombre, empresa, inicial }) {
  return (
    <div className="dqr-contacto">
      <span className="dqr-inicial" aria-hidden="true">
        {inicial}
      </span>
      <p className="dqr-grande">{nombre}</p>
      {empresa ? <p className="dqr-chico">{empresa}</p> : null}
    </div>
  )
}

function Ubicacion({ lugar, coordenadas }) {
  return (
    <div className="dqr-mapa">
      <svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path className="dqr-verde" d="M0 118 92 96l26 84H0Z" />
        <path className="dqr-agua" d="M286 0c-18 40 24 58 8 104-10 30 18 52 30 76h36V0Z" />
        <path className="dqr-calle" d="M-10 60 370 20M-10 140 370 100M70-10l40 200M180-10l36 200" />
        <path className="dqr-avenida" d="M-10 100 370 62M130-10l34 200" />
      </svg>
      <MapPin className="dqr-pin" weight="fill" aria-hidden="true" />
      <p>
        <strong>{lugar || 'Un punto en el mapa'}</strong>
        {coordenadas}
      </p>
    </div>
  )
}

function Evento({ nombre, dia, mes }) {
  return (
    <div className="dqr-evento">
      <span className="dqr-hoja" aria-hidden="true">
        <span>{mes || 'fecha'}</span>
        <strong>{dia || '?'}</strong>
      </span>
      <p className="dqr-grande">{nombre}</p>
    </div>
  )
}

function Texto({ texto }) {
  return <p className={texto.length > 420 ? 'dqr-nota dqr-nota-larga' : 'dqr-nota'}>{texto}</p>
}

function Vincula({ app }) {
  const billetera = app === 'billetera'
  return (
    <div className="dqr-vincula">
      <figure>
        <DeviceMobile weight="duotone" aria-hidden="true" />
        <figcaption>{billetera ? 'Tu billetera' : `Tu ${app}`}</figcaption>
      </figure>
      <span className="dqr-cable" aria-hidden="true" />
      <figure>
        <Laptop weight="duotone" aria-hidden="true" />
        <figcaption>{billetera ? 'Un sitio' : 'Otro aparato'}</figcaption>
      </figure>
    </div>
  )
}

function Llave({ servicio }) {
  return (
    <div className="dqr-llave">
      <Key weight="duotone" aria-hidden="true" />
      <p className="dqr-digitos" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((lugar) => (
          <span key={lugar} />
        ))}
      </p>
      {servicio ? <p className="dqr-grande">{servicio}</p> : null}
    </div>
  )
}

function Linea() {
  return (
    <svg className="dqr-sim" viewBox="0 0 120 150" aria-hidden="true">
      <path className="dqr-sim-cuerpo" d="M14 4h62l30 30v98a14 14 0 0 1-14 14H28a14 14 0 0 1-14-14V4Z" />
      <rect className="dqr-sim-chip" x="34" y="66" width="52" height="52" rx="10" />
      <path className="dqr-sim-lineas" d="M34 84h16M34 100h16M70 84h16M70 100h16M52 66v12M68 66v12M52 106v12M68 106v12M50 78h20v28H50z" />
    </svg>
  )
}

const ICONOS = { app: AppWindow, instala: DownloadSimple, peligro: Code, desconocido: Question }

function Simple({ tipo, app }) {
  const Icono = ICONOS[tipo] ?? Question
  return (
    <div className="dqr-simple">
      <Icono weight="duotone" aria-hidden="true" />
      {app ? <p className="dqr-app">{app}</p> : null}
    </div>
  )
}

const DIBUJOS = {
  wifi: Wifi,
  pago: Pago,
  sms: Sms,
  telefono: Telefono,
  correo: Correo,
  contacto: Contacto,
  ubicacion: Ubicacion,
  evento: Evento,
  texto: Texto,
  vincula: Vincula,
  llave: Llave,
  linea: Linea,
}

function DibujoDelCodigo({ vista }) {
  const Dibujo = DIBUJOS[vista.tipo] ?? Simple
  return (
    <div className={`dqr dqr-de-${vista.tipo}`}>
      <Dibujo {...vista} />
    </div>
  )
}

export default DibujoDelCodigo
