import { useMemo, useState } from 'react'
import { animoDeNivel } from '../lib/animoFaro.js'
import { respuestaDelBuscador } from '../lib/buscadorPortada.js'
import { NOMBRE_TIPO, tipoDeEntrada } from '../lib/safelinkApp.js'
import CajaPublica from './CajaPublica.jsx'
import FaroPersonaje from './FaroPersonaje.jsx'
import './BuscadorPortada.css'

function Anticipo({ texto, respuesta }) {
  if (respuesta) {
    return (
      <>
        <span className="bp-chip">{respuesta.etiqueta}</span>
        <p>
          <strong>{respuesta.frase}</strong> {respuesta.detalle}
        </p>
      </>
    )
  }
  if (texto.trim()) {
    return (
      <p>
        <strong>Parece {NOMBRE_TIPO[tipoDeEntrada(texto)]}.</strong> Tocá Revisar y te decimos el color, qué te quieren sacar y por qué.
      </p>
    )
  }
  return <p>Si pegás un enlace, el color de la dirección aparece acá al instante.</p>
}

function BuscadorPortada({ conSesion = false }) {
  const [texto, setTexto] = useState('')
  const respuesta = useMemo(() => respuestaDelBuscador(texto), [texto])

  return (
    <div className="bp">
      <CajaPublica texto={texto} onTexto={setTexto} />
      <div className={`bp-resultado bp-${respuesta?.nivel ?? 'vacio'}`} aria-live="polite">
        <span className="bp-faro" aria-hidden="true">
          <FaroPersonaje cara animo={animoDeNivel(respuesta?.nivel)} />
        </span>
        <Anticipo texto={texto} respuesta={respuesta} />
      </div>
      <p className="bp-pie">
        {respuesta ? 'Este primer color mira solo la dirección. Con Revisar miramos también a dónde lleva. ' : ''}
        {conSesion ? 'Lo que revisás queda en tu historial.' : 'Lo que revisás no se guarda.'}
      </p>
    </div>
  )
}

export default BuscadorPortada
