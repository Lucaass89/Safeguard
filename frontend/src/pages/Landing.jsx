import { Link } from 'react-router'
import BuscadorPortada from '../components/BuscadorPortada.jsx'
import CarruselEstafas from '../components/CarruselEstafas.jsx'
import PantallasApp from '../components/PantallasApp.jsx'
import { CabeceraPublica, PiePublico } from '../components/Publico.jsx'
import { formatoUsd, TRAMOS } from '../lib/precioPhishguard.js'
import './Portada.css'

const COLORES = [
  ['verde', 'Verde', 'No vimos nada raro. Igual, fijate que sea el sitio que esperabas.'],
  ['amarillo', 'Amarillo', 'Hay algo dudoso. Mejor entrá vos al sitio oficial, sin usar el enlace.'],
  ['rojo', 'Rojo', 'Tiene señales de engaño. No lo abras ni pongas datos.'],
]

const PRECIO_DESDE = formatoUsd(TRAMOS[TRAMOS.length - 1].centavos / 100)

function Landing() {
  return (
    <div className="pub tapa">
      <CabeceraPublica />

      <main>
        <section className="tapa-hero">
          <div className="pub-ancho tapa-hero-grilla">
            <div className="tapa-hero-texto">
              <h1>¿Te llegó un mensaje raro? Revisalo antes de tocar el enlace.</h1>
              <p className="pub-entrada">
                Pegá la dirección que te mandaron. Te decimos con un color si parece un engaño y te explicamos por qué.
                Es gratis y no necesitás cuenta.
              </p>
              <BuscadorPortada />
            </div>

            <aside className="tapa-colores" aria-labelledby="tapa-colores-titulo">
              <h2 id="tapa-colores-titulo" className="pub-rotulo">
                Cómo leer el resultado
              </h2>
              <dl>
                {COLORES.map(([nivel, nombre, texto]) => (
                  <div key={nivel} className={`tapa-color tapa-color-${nivel}`}>
                    <dt>{nombre}</dt>
                    <dd>{texto}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>
        </section>

        <section className="pub-seccion tapa-estafas">
          <div className="pub-ancho">
            <CarruselEstafas />
          </div>
        </section>

        <section className="tapa-caminos" aria-labelledby="tapa-caminos-titulo">
          <h2 id="tapa-caminos-titulo" className="visualmente-oculto">
            Dos herramientas
          </h2>
          <article className="tapa-camino tapa-camino-safelink">
            <div className="tapa-camino-adentro">
              <p className="pub-rotulo">Para vos, gratis</p>
              <h3>SafeLink</h3>
              <p>
                Revisás un enlace, un código QR, un PDF, un correo o un mensaje de WhatsApp antes de abrirlo. Está en la
                web, en una app para Android y como extensión de Chrome.
              </p>
              <Link className="pub-enlace" to="/personas">
                Conocer SafeLink
              </Link>
            </div>
          </article>
          <article className="tapa-camino tapa-camino-phishguard">
            <div className="tapa-camino-adentro">
              <p className="pub-rotulo">Para empresas y escuelas, desde {PRECIO_DESDE} por persona</p>
              <h3>PhishGuard</h3>
              <p>
                Le mandás a tu equipo mensajes de práctica que imitan estafas reales. Quien cae ve en el momento qué tenía
                que mirar, y vos ves en qué áreas conviene reforzar. Nadie recibe un reto.
              </p>
              <Link className="pub-enlace" to="/empresas">
                Conocer PhishGuard
              </Link>
            </div>
          </article>
        </section>

        <section className="pub-seccion tapa-app">
          <div className="pub-ancho">
            <PantallasApp />
          </div>
        </section>

        <section className="pub-seccion tapa-equipo" aria-labelledby="tapa-equipo-titulo">
          <div className="pub-ancho pub-dos">
            <h2 id="tapa-equipo-titulo">Quiénes estamos detrás</h2>
            <div>
              <p>
                SafeGuard es el trabajo final de Lucas Acosta, Fermín Lavin y Mauricio Matos para la carrera de Analista
                de Sistemas. Lo armamos en Argentina, pensando en los engaños que llegan acá: el paquete retenido, el
                familiar con número nuevo, el aviso falso del banco.
              </p>
              <p>
                Si algo no se entiende, encontrás un error o te llegó una estafa que no detectamos, contanos. Los
                mensajes los leemos nosotros.
              </p>
              <p className="tapa-equipo-enlace">
                <Link className="pub-enlace" to="/contacto">
                  Escribinos
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>

      <PiePublico />
    </div>
  )
}

export default Landing
