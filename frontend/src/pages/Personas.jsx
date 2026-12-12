import { Link } from 'react-router'
import BuscadorPortada from '../components/BuscadorPortada.jsx'
import CarruselEstafas from '../components/CarruselEstafas.jsx'
import Marco from '../components/Marco.jsx'
import PantallasApp from '../components/PantallasApp.jsx'
import VideoInstalar from '../components/VideoInstalar.jsx'
import { useApk } from '../lib/useApk.js'
import { useSesion } from '../lib/useSesion.js'
import './Personas.css'

const QUE_REVISA = ['Enlaces', 'Códigos QR', 'Mensajes de WhatsApp o SMS', 'Correos', 'PDF']

const semaforo = [
  {
    nivel: 'verde',
    titulo: 'Seguro',
    simbolo: '✓',
    texto: 'No aparecieron señales de riesgo. Igual, mirá que la dirección sea la del sitio oficial.',
  },
  {
    nivel: 'amarillo',
    titulo: 'Precaución',
    simbolo: '!',
    texto: 'Hay algo raro, por ejemplo un sitio creado hace pocos días. Revisá bien antes de seguir.',
  },
  {
    nivel: 'rojo',
    titulo: 'Peligroso',
    simbolo: '✕',
    texto: 'Hay señales fuertes de engaño o el sitio ya fue denunciado. No lo abras ni pongas datos.',
  },
]

const TRAZOS = {
  familia: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', 'M3.5 20a5.5 5.5 0 0 1 11 0', 'M16.5 11.5a3 3 0 1 0 0-6', 'M17.5 20H20.5a4.5 4.5 0 0 0-3-4.2'],
  faro: ['M6 5.5h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H10l-4 3v-3a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z', 'M9 11h.01M12 11h.01M15 11h.01'],
}

const ademas = [
  {
    icono: 'faro',
    titulo: 'Faro te explica el resultado',
    texto: 'Un chat que te dice con palabras simples por qué dio ese color y qué conviene hacer. Está en la web y en la app, con tu cuenta.',
  },
  {
    icono: 'familia',
    titulo: 'Cuidá a un familiar',
    texto: 'Desde el perfil, la persona que querés cuidar te pasa un código. Si revisa algo con su cuenta y da rojo, te llega un aviso al celular.',
  },
]

function Icono({ nombre }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TRAZOS[nombre].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

function Personas() {
  const { sesion } = useSesion()
  const apk = useApk()

  return (
    <Marco interior>
      <div className="pe">
        <section className="pe-hero" aria-labelledby="pe-titulo">
          <div className="pe-hero-brillo" aria-hidden="true" />
          <div className="pe-ancho pe-hero-grilla">
            <div className="pe-hero-texto">
              <p className="pe-eti">SafeLink · Para vos · Gratis</p>
              <h1 id="pe-titulo">Revisá antes de abrir.</h1>
              <p className="pe-sub">
                Enlaces, QR, PDF y mensajes: te decimos con un color si parece un engaño y por qué. Probalo acá sin cuenta, o
                llevalo donde te llegan las cosas: la app lee QR y lo que te comparten por WhatsApp, y la extensión te avisa
                antes de hacer clic.
              </p>
              <div className="pe-acciones">
                <a className="pe-boton" href={apk} download>
                  Bajar la app para Android
                </a>
                <a className="pe-boton-sec" href="#instalar">
                  Instalar la extensión de Chrome
                </a>
              </div>
              <ul className="pe-revisa" aria-label="Qué podés revisar">
                {QUE_REVISA.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div id="revisar" className="pe-probar" aria-labelledby="pe-revisar-titulo">
              <h2 id="pe-revisar-titulo">Probalo ahora, sin cuenta</h2>
              <BuscadorPortada />
            </div>
          </div>
        </section>

        <section className="pe-seccion" aria-labelledby="pe-colores">
          <div className="pe-ancho">
            <p className="pe-eti">El semáforo</p>
            <h2 id="pe-colores" className="pe-titulo">
              Qué significa cada color
            </h2>
            <div className="pe-colores">
              {semaforo.map((item) => (
                <article key={item.nivel} className={`pe-color pe-color-${item.nivel}`}>
                  <span className="pe-color-simbolo" aria-hidden="true">
                    {item.simbolo}
                  </span>
                  <h3>{item.titulo}</h3>
                  <p>{item.texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="pe-seccion pe-seccion-alterna" aria-label="Estafas que circulan hoy">
          <div className="pe-ancho portada">
            <CarruselEstafas />
          </div>
        </section>

        <section className="pe-seccion" aria-label="Cómo funciona la app">
          <div className="pe-ancho portada pe-recorrido">
            <PantallasApp conBoton={false} />
          </div>
        </section>

        <section id="instalar" className="pe-seccion pe-seccion-alterna" aria-labelledby="pe-extension-titulo">
          <div className="pe-ancho pe-extension">
            <div className="pe-extension-texto">
              <p className="pe-eti">Extensión de Chrome</p>
              <h2 id="pe-extension-titulo" className="pe-titulo">
                Que SafeLink te avise solo
              </h2>
              <p>
                Revisa la página que estás viendo y pone un color en el ícono de la barra. En Google, Bing y DuckDuckGo
                pone un círculo de color al lado de cada resultado, antes de que hagas clic. No bloquea nada y no guarda
                tu historial.
              </p>
              <p>
                Todavía no está en la tienda de Chrome, así que se instala a mano en el modo de desarrollador. Mirá el
                video: son seis pasos.
              </p>
              <a className="pe-boton" href="/safelink.zip" download="safelink.zip">
                Descargar la extensión
              </a>
            </div>
            <div className="pe-extension-video">
              <VideoInstalar />
            </div>
          </div>
        </section>

        <section className="pe-seccion" aria-labelledby="pe-ademas">
          <div className="pe-ancho">
                        <h2 id="pe-ademas" className="pe-titulo">
              Además, con tu cuenta
            </h2>
            <div className="pe-ademas">
              {ademas.map((item) => (
                <article key={item.titulo} className="pe-lugar">
                  <span className="pe-lugar-icono">
                    <Icono nombre={item.icono} />
                  </span>
                  <h3>{item.titulo}</h3>
                  <p>{item.texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="pe-cierre" aria-labelledby="pe-cierre-titulo">
          <div className="pe-ancho pe-cierre-centro">
            <h2 id="pe-cierre-titulo">¿Querés guardar lo que revisás?</h2>
            <p>
              La cuenta es opcional. Solo guarda tu historial y tus reportes, para que los veas en la web y en la app.{' '}
              <Link to="/privacidad">Qué se guarda</Link>.
            </p>
            <Link className="pe-boton" to={sesion ? '/panel?app=safelink' : '/ingresar'}>
              {sesion ? 'Ir a SafeLink' : 'Crear mi cuenta gratis'}
            </Link>
          </div>
        </section>
      </div>
    </Marco>
  )
}

export default Personas
