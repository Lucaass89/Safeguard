import { useState } from 'react'
import { Link } from 'react-router'
import { PREGUNTAS_FARO, preguntaFaro } from '../lib/conoceAFaro.js'
import { momentoDelDia } from '../lib/saludo.js'
import { Paisaje, Roca } from './Bienvenida.jsx'
import FaroPersonaje from './FaroPersonaje.jsx'
import './ConoceAFaro.css'

function ConoceAFaro() {
  const [momento] = useState(() => momentoDelDia(new Date().getHours()))
  const [elegida, setElegida] = useState(PREGUNTAS_FARO[0].id)
  const actual = preguntaFaro(elegida)

  return (
    <section className={`caf bienvenida-cielo bienvenida-cielo-${momento}`} aria-labelledby="caf-titulo">
      <Paisaje momento={momento} faro={false} />
      <div className="sgp-ancho caf-grilla">
        <div className="caf-texto">
          <p className="caf-eti">Nuestra mascota</p>
          <h2 id="caf-titulo">Te presentamos a Faro.</h2>
          <p className="caf-bajada">
            Faro te explica cada resultado de SafeLink con palabras simples, en la web y en la app. El color lo decide el
            detector; Faro te cuenta por qué y qué conviene hacer.
          </p>
          <p className="caf-pide" id="caf-pide">
            Tocá una pregunta y mirá qué te dice:
          </p>
          <div className="caf-preguntas" role="group" aria-labelledby="caf-pide">
            {PREGUNTAS_FARO.map((item) => (
              <button
                key={item.id}
                type="button"
                className="caf-pregunta"
                aria-pressed={item.id === actual.id}
                aria-controls="caf-respuesta"
                onClick={() => setElegida(item.id)}
              >
                {item.pregunta}
              </button>
            ))}
          </div>
          <Link className="sg-boton caf-boton" to="/personas#revisar">
            Probar con algo que me llegó
          </Link>
        </div>

        <div className="caf-escena">
          <div className="caf-globo" id="caf-respuesta" aria-live="polite">
            <strong>Faro</strong>
            <p key={actual.id}>{actual.respuesta}</p>
          </div>
          <div className="caf-faro" aria-hidden="true">
            {momento === 'dia' ? null : <div className="caf-haz" />}
            <FaroPersonaje sinLuz animo={actual.animo} brazos={actual.brazos} />
            <Roca className="bienvenida-roca caf-roca" />
          </div>
        </div>
      </div>
    </section>
  )
}

export default ConoceAFaro
