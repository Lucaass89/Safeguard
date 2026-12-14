import { ClipboardText } from '@phosphor-icons/react/dist/csr/ClipboardText'
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple'
import { QrCode } from '@phosphor-icons/react/dist/csr/QrCode'
import { useMemo } from 'react'
import { historialDeEjemplo } from '../lib/escenaIngresar.js'
import Celular from './Celular.jsx'
import ChipEstado from './ChipEstado.jsx'
import { TarjetaTablero } from './DibujosEmpresas.jsx'
import FaroPersonaje from './FaroPersonaje.jsx'
import Logo from './Logo.jsx'
import './EscenaIngresar.css'

const ICONOS = { web: LinkSimple, qr: QrCode }

function EscenaIngresar() {
  const historial = useMemo(() => historialDeEjemplo(), [])
  return (
    <div className="ei" aria-hidden="true">
      <div className="ei-haz" />
      <div className="ei-puntos" />
      <Celular className="ei-celular">
        <div className="ei-app">
          <p className="ei-app-cabeza">
            <Logo className="ei-app-logo" />
            SafeLink
          </p>
          <div className="ei-pegar">
            <span className="ei-pegar-icono">
              <ClipboardText weight="duotone" />
            </span>
            <span className="ei-pegar-texto">
              <strong>Pegar lo que copiaste</strong>
              <span>Un enlace, un mensaje o un correo.</span>
            </span>
          </div>
          <p className="ei-app-titulo">Lo que revisaste</p>
          <ul className="ei-lista">
            {historial.map((item, indice) => {
              const Icono = ICONOS[item.entrada] ?? LinkSimple
              return (
                <li key={item.url} className={`ei-fila ei-fila-${item.color}`} style={{ '--orden': indice }}>
                  <span className="ei-fila-icono">
                    <Icono weight="bold" />
                  </span>
                  <span className="ei-fila-texto">
                    <strong>{item.dominio}</strong>
                    <span className="ei-fila-meta">
                      <ChipEstado nivel={item.estado} />
                      <span>{item.cuando}</span>
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="ei-faro">
            <span className="ei-faro-cara">
              <FaroPersonaje cara />
            </span>
            Preguntale a Faro
          </p>
        </div>
      </Celular>
      <p className="ei-nota">
        Con cuenta, lo que revisás queda guardado
        <svg className="ei-nota-flecha" viewBox="0 0 64 40">
          <path d="M60 6C44 6 24 14 9 31" />
          <path d="M7 19l1 13 13-2" />
        </svg>
      </p>
      <TarjetaTablero className="ei-tablero" />
    </div>
  )
}

export default EscenaIngresar
