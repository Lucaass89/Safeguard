import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import BuscadorPortada from '../components/BuscadorPortada.jsx'
import { CabeceraPublica, PiePublico } from '../components/Publico.jsx'
import VideoInstalar from '../components/VideoInstalar.jsx'
import { useSesion } from '../lib/useSesion.js'
import './Personas.css'

const COLORES = [
  ['verde', 'Verde', 'No aparecieron señales de riesgo. Igual, mirá que la dirección sea la del sitio que esperabas.'],
  ['amarillo', 'Amarillo', 'Hay algo raro, por ejemplo un sitio creado hace pocos días. Mejor entrá vos al sitio oficial.'],
  ['rojo', 'Rojo', 'Hay señales fuertes de engaño o el sitio ya fue denunciado. No lo abras ni pongas datos.'],
]

const DONDE = [
  ['En la web', 'Pegás lo que te llegó en esta página o en tu panel y ves el color al instante. No hay que instalar nada.'],
  ['En el celular', 'La app para Android lee códigos QR con la cámara, revisa lo que le compartís desde WhatsApp y te avisa si copiaste un enlace peligroso.'],
  ['En Chrome', 'La extensión mira la página que tenés abierta y pinta el ícono de la barra con el color. Avisa, no bloquea.'],
  ['Con Faro', 'Si no entendés por qué dio un color, le preguntás a Faro, el chat de SafeLink, y te lo explica con palabras simples.'],
]

function useApk() {
  const [apk, setApk] = useState('/app/safeguard-1.7.apk')
  useEffect(() => {
    let activo = true
    fetch('/app/version.json', { cache: 'no-store' })
      .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
      .then((datos) => {
        if (activo && typeof datos?.archivo === 'string' && datos.archivo.startsWith('/app/')) setApk(datos.archivo)
      })
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [])
  return apk
}

function Personas() {
  const { sesion } = useSesion()
  const apk = useApk()

  return (
    <div className="pub pe">
      <CabeceraPublica />

      <main>
        <section className="pe-hero" aria-labelledby="pe-titulo">
          <div className="pub-ancho pe-hero-grilla">
            <div>
              <p className="pub-rotulo">SafeLink, gratis</p>
              <h1 id="pe-titulo">Antes de tocar el enlace, fijate qué color da.</h1>
              <p className="pub-entrada">
                Pegá lo que te llegó y SafeLink te dice si conviene abrirlo y por qué. Sirve para enlaces, códigos QR,
                PDF, correos y mensajes de WhatsApp o SMS.
              </p>
              <BuscadorPortada />
            </div>
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="pe-colores">
          <div className="pub-ancho pub-dos">
            <div>
              <h2 id="pe-colores">Qué significa cada color</h2>
              <p className="pe-nota">
                A veces da gris: es cuando no lo pudimos revisar del todo. En ese caso no lo abras hasta confirmarlo por otro lado.
              </p>
            </div>
            <dl className="pub-colores pe-colores">
              {COLORES.map(([nivel, nombre, texto]) => (
                <div key={nivel} className={`pub-color pub-color-${nivel}`}>
                  <dt>{nombre}</dt>
                  <dd>{texto}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="pe-donde">
          <div className="pub-ancho">
            <h2 id="pe-donde">Usalo donde te quede cómodo</h2>
            <div className="pe-donde">
              {DONDE.map(([titulo, texto]) => (
                <article key={titulo}>
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </article>
              ))}
            </div>
            <div className="pub-botones">
              <a className="pub-boton" href={apk} download>
                Bajar la app para Android
              </a>
              <a className="pub-boton-sec" href="#instalar">
                Instalar la extensión de Chrome
              </a>
              {sesion ? (
                <Link className="pub-boton-sec" to="/panel/historial">
                  Ver lo que revisé
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        <section id="instalar" className="pub-seccion" aria-labelledby="pe-extension">
          <div className="pub-ancho pe-extension">
            <div className="pe-extension-texto">
              <h2 id="pe-extension">La extensión de Chrome</h2>
              <p>
                Mira la página que estás viendo y pone el color en el ícono de la barra. No bloquea nada y no guarda tu
                historial.
              </p>
              <p>
                Todavía no está en la tienda de Chrome, así que se instala a mano, en el modo de desarrollador. Son seis
                pasos y en el video se ven todos.
              </p>
              <div className="pub-botones">
                <a className="pub-boton" href="/safelink.zip" download="safelink.zip">
                  Descargar la extensión
                </a>
              </div>
            </div>
            <VideoInstalar />
          </div>
        </section>

        <section className="pub-seccion pe-cierre" aria-labelledby="pe-cierre">
          <div className="pub-ancho pub-dos">
            <h2 id="pe-cierre">¿Querés guardar lo que revisás?</h2>
            <div>
              <p>
                No hace falta tener cuenta. Si te hacés una, se guardan tu historial y tus reportes, y los ves en la web y
                en la app. <Link className="pe-subrayado" to="/privacidad">Qué se guarda y qué no</Link>.
              </p>
              <div className="pub-botones">
                <Link className="pub-boton" to={sesion ? '/panel?app=safelink' : '/ingresar'}>
                  {sesion ? 'Ir a SafeLink' : 'Crear mi cuenta gratis'}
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

export default Personas
