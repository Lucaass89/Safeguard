import { Link, Navigate, useParams } from 'react-router'
import { CabeceraPublica, PiePublico } from '../components/Publico.jsx'
import { funciones, partes } from '../lib/funciones.js'
import { useSesion } from '../lib/useSesion.js'
import './Funcion.css'

const coloresSemaforo = [
  ['verde', 'Verde', 'Seguí'],
  ['amarillo', 'Amarillo', 'Revisá'],
  ['rojo', 'Rojo', 'No lo abras'],
]

function Muestra({ muestra }) {
  if (muestra.semaforo) {
    return (
      <figure className="fn-muestra" aria-label={muestra.etiqueta}>
        <figcaption>{muestra.etiqueta}</figcaption>
        <ul className="fn-luces">
          {coloresSemaforo.map(([color, nombre, accion]) => (
            <li key={color} className={`fn-luz fn-${color}`}>
              <span className="fn-punto" aria-hidden="true" />
              <strong>{nombre}</strong>
              <span>{accion}</span>
            </li>
          ))}
        </ul>
      </figure>
    )
  }

  return (
    <figure className="fn-muestra" aria-label={muestra.etiqueta}>
      <figcaption>{muestra.etiqueta}</figcaption>
      <dl className="fn-entrada">
        {muestra.entrada.map(([clave, valor]) => (
          <div key={clave}>
            <dt>{clave}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      <div className={`fn-veredicto fn-${muestra.color}`}>
        <span className="fn-punto" aria-hidden="true" />
        <strong>{muestra.veredicto}</strong>
      </div>
      <ul className="fn-motivos">
        {muestra.motivos.map((motivo) => (
          <li key={motivo}>{motivo}</li>
        ))}
      </ul>
    </figure>
  )
}

function Funcion() {
  const { id } = useParams()
  const { sesion } = useSesion()
  const funcion = funciones[id]

  if (!funcion) return <Navigate to="/" replace />

  const parte = partes[funcion.parte]
  const { accion } = funcion
  const pideCuenta = accion.cuenta && !sesion
  const destino = pideCuenta ? '/ingresar' : accion.ruta
  const textoAccion = pideCuenta ? 'Ingresar para usarlo' : accion.texto

  return (
    <div className="pub fn">
      <CabeceraPublica />
      <main>
        <header className="fn-hero">
          <div className="pub-ancho">
            <nav className="fn-migas" aria-label="Estás en">
              <Link to="/">Inicio</Link>
              <span aria-hidden="true">/</span>
              <Link to={parte.ruta}>{funcion.parte}</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{funcion.titulo}</span>
            </nav>
            <div className="fn-hero-grilla">
              <div>
                <h1>{funcion.titulo}</h1>
                <p className="pub-entrada">{funcion.bajada}</p>
                <div className="pub-botones">
                  <Link className="pub-boton" to={destino}>
                    {textoAccion}
                  </Link>
                  <a className="pub-boton-sec" href="#como-funciona">
                    Ver cómo funciona
                  </a>
                </div>
              </div>
              <Muestra muestra={funcion.muestra} />
            </div>
          </div>
        </header>

        <section className="pub-seccion" id="como-funciona" aria-labelledby="fn-como">
          <div className="pub-ancho">
            <h2 id="fn-como">Cómo funciona</h2>
            <ol className="fn-pasos">
              {funcion.pasos.map(([titulo, texto], indice) => (
                <li key={titulo}>
                  <span className="fn-numero" aria-hidden="true">
                    {indice + 1}
                  </span>
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="fn-reglas">
          <div className="pub-ancho pub-dos">
            <h2 id="fn-reglas">Para recordar</h2>
            <ol className="fn-consejos">
              {funcion.consejos.map((consejo) => (
                <li key={consejo}>{consejo}</li>
              ))}
            </ol>
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="fn-dudas">
          <div className="pub-ancho pub-dos">
            <h2 id="fn-dudas">Preguntas frecuentes</h2>
            <div>
              <div className="fn-preguntas">
                {funcion.preguntas.map(([pregunta, respuesta]) => (
                  <details key={pregunta}>
                    <summary>{pregunta}</summary>
                    <p>{respuesta}</p>
                  </details>
                ))}
              </div>
              <p className="fn-nota">{funcion.nota}</p>
            </div>
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="fn-cierre">
          <div className="pub-ancho pub-dos">
            <h2 id="fn-cierre">¿Lo probás ahora?</h2>
            <div>
              <p className="fn-cierre-texto">
                {accion.cuenta
                  ? 'Probalo con algo que te haya llegado hoy. Tarda menos de un minuto.'
                  : 'Conocé el resto de la plataforma y elegí por dónde empezar.'}
              </p>
              <div className="pub-botones">
                <Link className="pub-boton" to={destino}>
                  {textoAccion}
                </Link>
                <Link className="pub-boton-sec" to={parte.ruta}>
                  Volver a {funcion.parte}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PiePublico />
    </div>
  )
}

export default Funcion
