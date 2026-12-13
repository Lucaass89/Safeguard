import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { HandHeart } from '@phosphor-icons/react/dist/csr/HandHeart'
import { Lighthouse } from '@phosphor-icons/react/dist/csr/Lighthouse'
import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck'
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle'
import { XCircle } from '@phosphor-icons/react/dist/csr/XCircle'
import { Link } from 'react-router'
import BuscadorPortada from '../components/BuscadorPortada.jsx'
import CarruselEstafas from '../components/CarruselEstafas.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import Logo from '../components/Logo.jsx'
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
    icono: CheckCircle,
    texto: 'No aparecieron señales de riesgo. Igual, mirá que la dirección sea la del sitio oficial.',
  },
  {
    nivel: 'amarillo',
    titulo: 'Precaución',
    icono: WarningCircle,
    texto: 'Hay algo raro, por ejemplo un sitio creado hace pocos días. Revisá bien antes de seguir.',
  },
  {
    nivel: 'rojo',
    titulo: 'Peligroso',
    icono: XCircle,
    texto: 'Hay señales fuertes de engaño o el sitio ya fue denunciado. No lo abras ni pongas datos.',
  },
]

const ademas = [
  {
    icono: Lighthouse,
    titulo: 'Faro te explica el resultado',
    texto: 'Un chat que te dice con palabras simples por qué dio ese color y qué conviene hacer. Está en la web y en la app, con tu cuenta.',
  },
  {
    icono: HandHeart,
    titulo: 'Cuidá a un familiar',
    texto: 'Desde el perfil, la persona que querés cuidar te pasa un código. Si revisa algo con su cuenta y da rojo, te llega un aviso al celular.',
  },
]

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
              <p className="pe-eti sg-chip">
                <ShieldCheck weight="duotone" aria-hidden="true" />
                SafeLink · Para vos · Gratis
              </p>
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
            <h2 id="pe-colores" className="pe-titulo">
              Qué significa cada color
            </h2>
            <div className="pe-colores">
              {semaforo.map(({ nivel, titulo, icono: Simbolo, texto }) => (
                <article key={nivel} className={`pe-color pe-color-${nivel}`}>
                  <Simbolo className="pe-color-simbolo" weight="duotone" aria-hidden="true" />
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </article>
              ))}
            </div>
            <p className="pe-color-gris">
              <span className="pe-color-gris-punto" aria-hidden="true" />
              <span>
                <strong>Gris:</strong> no lo pudimos revisar del todo. No lo abras hasta confirmarlo: si dice ser un banco, un
                organismo o una tienda, entrá escribiendo vos la dirección oficial.
              </span>
            </p>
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

        <section className="pe-seccion sg-invertida" aria-labelledby="pe-ademas">
          <div className="pe-ancho">
            <h2 id="pe-ademas" className="pe-titulo">
              Además, con tu cuenta
            </h2>
            <div className="pe-ademas">
              {ademas.map((item) => (
                <article key={item.titulo} className="pe-lugar">
                  <IconoDuo icono={item.icono} tamano="grande" />
                  <h3>{item.titulo}</h3>
                  <p>{item.texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="sg-banda pe-cierre" aria-labelledby="pe-cierre-titulo">
          <Logo className="sg-banda-logo" />
          <div className="pe-ancho pe-cierre-centro">
            <h2 id="pe-cierre-titulo">¿Querés guardar lo que revisás?</h2>
            <p>La cuenta es opcional. Solo guarda tu historial y tus reportes, para que los veas en la web y en la app.</p>
            <div className="pe-cierre-botones">
              <Link className="sg-boton sg-boton-blanco" to={sesion ? '/panel?app=safelink' : '/ingresar'}>
                {sesion ? 'Ir a SafeLink' : 'Crear mi cuenta gratis'}
              </Link>
              <Link className="sg-boton-sec sg-boton-vidrio" to="/privacidad">
                Qué se guarda
              </Link>
            </div>
          </div>
        </section>
      </div>
    </Marco>
  )
}

export default Personas
