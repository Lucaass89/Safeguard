import { ChatText } from '@phosphor-icons/react/dist/csr/ChatText'
import { useId, useState } from 'react'
import { ESTAFA_POR_DENTRO, pistasNumeradas } from '../lib/estafaPorDentro.js'
import { partirFinal } from '../lib/partirFinal.js'
import './EstafaPorDentro.css'

const DATOS = pistasNumeradas(ESTAFA_POR_DENTRO)

function Marca({ parte, activa, alElegir, idDe }) {
  const [inicio, final] = partirFinal(parte.texto)
  return (
    <span
      role="button"
      tabIndex={0}
      className={activa === parte.pista ? 'epd-marca epd-marca-activa' : 'epd-marca'}
      aria-describedby={idDe(parte.pista)}
      aria-pressed={activa === parte.pista}
      onMouseEnter={() => alElegir(parte.pista)}
      onFocus={() => alElegir(parte.pista)}
      onClick={() => alElegir(parte.pista)}
      onKeyDown={(evento) => {
        if (evento.key === 'Enter' || evento.key === ' ') {
          evento.preventDefault()
          alElegir(parte.pista)
        }
      }}
    >
      {inicio}
      <span className="epd-junto">
        {final}
        {parte.numero ? (
          <span className="epd-numero" aria-hidden="true">
            {parte.numero}
          </span>
        ) : null}
      </span>
    </span>
  )
}

function EstafaPorDentro() {
  const base = useId().replace(/:/g, '')
  const [activa, setActiva] = useState(DATOS.pistas[0]?.id ?? null)
  const idDe = (pista) => `${base}-${pista}`

  return (
    <div className="epd">
      <figure className="epd-telefono" aria-label="Un SMS de ejemplo, con sus trampas marcadas">
        <div className="epd-pantalla">
          <p className="epd-canal">
            <ChatText weight="duotone" aria-hidden="true" />
            {ESTAFA_POR_DENTRO.canal}
          </p>
          <div className="epd-de">
            <span className="epd-avatar" aria-hidden="true">
              +54
            </span>
            <span className="epd-de-texto">
              <Marca parte={DATOS.remitente} activa={activa} alElegir={setActiva} idDe={idDe} />
              <span className="epd-hora">{ESTAFA_POR_DENTRO.hora}</span>
            </span>
          </div>
          <p className="epd-globo">
            {DATOS.partes.map((parte, indice) =>
              parte.pista ? (
                <Marca key={indice} parte={parte} activa={activa} alElegir={setActiva} idDe={idDe} />
              ) : (
                <span key={indice}>{parte.texto}</span>
              ),
            )}
          </p>
          <p className="epd-mano" aria-hidden="true">
            Tocá cada parte marcada
          </p>
        </div>
        <figcaption className="epd-pie">Mensaje inventado, armado con trampas que circulan hoy.</figcaption>
      </figure>

      <ol className="epd-pistas">
        {DATOS.pistas.map((pista) => (
          <li
            key={pista.id}
            id={idDe(pista.id)}
            className={activa === pista.id ? 'epd-pista epd-pista-activa' : 'epd-pista'}
            onMouseEnter={() => setActiva(pista.id)}
          >
            <span className="epd-pista-numero" aria-hidden="true">
              {pista.numero}
            </span>
            <span className="epd-pista-texto">
              <strong>{pista.titulo}</strong>
              <span>{pista.texto}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default EstafaPorDentro
