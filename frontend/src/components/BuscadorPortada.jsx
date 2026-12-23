import { useId, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { animoDeNivel } from '../lib/animoFaro.js'
import { respuestaDelBuscador } from '../lib/buscadorPortada.js'
import FaroPersonaje from './FaroPersonaje.jsx'
import './BuscadorPortada.css'

const EJEMPLO = 'https://mercadolibre-pagos-verificar.com/login'

function BuscadorPortada() {
  const id = useId()
  const [texto, setTexto] = useState(EJEMPLO)
  const respuesta = useMemo(() => respuestaDelBuscador(texto), [texto])
  const completo = `/panel/enlaces?url=${encodeURIComponent(texto.trim())}`

  return (
    <div className="bp">
      <form
        className="bp-barra"
        onSubmit={(evento) => {
          evento.preventDefault()
        }}
      >
        <label className="visualmente-oculto" htmlFor={`${id}-url`}>
          Pegá el enlace que te mandaron
        </label>
        <input
          id={`${id}-url`}
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck="false"
          value={texto}
          placeholder="Pegá acá el enlace que te mandaron"
          onChange={(evento) => setTexto(evento.target.value)}
          onFocus={(evento) => {
            if (texto === EJEMPLO) evento.target.select()
          }}
        />
        <Link className="bp-boton" to={respuesta ? completo : '/personas'}>
          Revisar
        </Link>
      </form>

      <div className={`bp-resultado bp-${respuesta?.nivel ?? 'vacio'}`} aria-live="polite">
        <span className="bp-faro" aria-hidden="true">
          <FaroPersonaje cara animo={animoDeNivel(respuesta?.nivel)} />
        </span>
        {respuesta ? (
          <>
            <span className="bp-chip">{respuesta.etiqueta}</span>
            <p>
              <strong>{respuesta.frase}</strong> {respuesta.detalle}
            </p>
          </>
        ) : (
          <p>{texto.trim() ? 'Eso no parece una dirección web. Probá con algo como ejemplo.com/promo' : 'Pegá un enlace y te mostramos el color al instante.'}</p>
        )}
      </div>
      <p className="bp-pie">
        Este primer chequeo mira solo la dirección y no se guarda. Con <b>Revisar</b> vas al análisis completo, que también
        mira a dónde lleva el enlace.
      </p>
    </div>
  )
}

export default BuscadorPortada
