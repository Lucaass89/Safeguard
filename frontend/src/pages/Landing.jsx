import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import CarruselEstafas from '../components/CarruselEstafas.jsx'
import Logo from '../components/Logo.jsx'
import BuscadorPortada from '../components/BuscadorPortada.jsx'
import TemaControl from '../components/TemaControl.jsx'
import { useApk } from '../lib/useApk.js'
import { useSesion } from '../lib/useSesion.js'
import { pasosCampana } from '../lib/pasosCampana.js'
import { formatoUsd, TRAMOS } from '../lib/precioPhishguard.js'
import marcas from '../data/marcas.json'
import './Portada.css'

const UTILIDADES = {
  extension: ['M9 4.5h3.5v2a1.5 1.5 0 0 0 3 0v-2H19v4.5h-2a1.5 1.5 0 0 0 0 3h2V19h-4.5v-2a1.5 1.5 0 0 0-3 0v2H5v-4.5h2a1.5 1.5 0 0 0 0-3H5V4.5h4z'],
  precios: ['M4 12.5 12.5 4H20v7.5L11.5 20z', 'M15.5 8.5h.01'],
  contacto: ['M4 6.5h16v11H4z', 'm4.5 7 7.5 6 7.5-6'],
  flecha: ['M5 12h14', 'm13 6 6 6-6 6'],
  web: ['M4 5.5h16v11H4z', 'M9 20h6', 'M12 16.5V20'],
  celular: ['M8 3.5h8a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.5Z', 'M11 17.5h2'],
  chrome: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', 'M12 8.5h8.2', 'M9 13.8 4.9 6.8', 'M15 13.8l-4 7.1'],
}

function IconoChico({ nombre, className = 'portada-icono-chico' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {UTILIDADES[nombre].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

const semaforo = [
  ['verde', 'Verde', 'no vimos nada raro'],
  ['amarillo', 'Amarillo', 'mirá bien antes de seguir'],
  ['rojo', 'Rojo', 'no lo abras'],
]

const desde = formatoUsd(TRAMOS[TRAMOS.length - 1].centavos / 100)

const criterios = [
  {
    cifra: 'Propio',
    titulo: 'Un detector hecho acá',
    texto: 'Mira la dirección, cuánto hace que existe el dominio y adónde te lleva, con datos públicos del registro, los certificados y el DNS. El color lo decide SafeGuard.',
  },
  {
    cifra: String(marcas.marcas.length),
    titulo: 'Marcas vigiladas',
    texto: 'Bancos, billeteras, correos, ARCA, ANSES y redes. Si alguien usa su nombre en un dominio que no es el oficial, da rojo.',
  },
  {
    cifra: '50.000',
    titulo: 'Sitios conocidos',
    texto: 'Los más visitados del mundo, según la lista Tranco. Sirven para no asustarte con páginas legítimas.',
  },
  {
    cifra: '6 h',
    titulo: 'Denuncias al día',
    texto: 'Cada 6 horas sumamos la lista pública de OpenPhish a lo que reportan las personas que usan SafeGuard.',
  },
]

function Marca() {
  return <Logo className="portada-escudo" />
}

function Landing() {
  const { sesion } = useSesion()
  const cabecera = useRef(null)
  const [menu, setMenu] = useState(false)
  const [baja, setBaja] = useState(false)
  const destino = sesion ? '/panel' : '/ingresar'
  const etiqueta = sesion ? 'Mi panel' : 'Ingresar'
  const apk = useApk()

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    const previo = meta?.getAttribute('content')

    function pintar() {
      const claro = document.documentElement.dataset.tema !== 'oscuro'
      meta?.setAttribute('content', claro ? '#f3ebde' : '#070d1a')
    }

    pintar()
    window.addEventListener('sg-tema', pintar)
    return () => {
      window.removeEventListener('sg-tema', pintar)
      if (previo) meta?.setAttribute('content', previo)
    }
  }, [])

  useEffect(() => {
    function alBajar() {
      setBaja(window.scrollY > 8)
    }
    alBajar()
    window.addEventListener('scroll', alBajar, { passive: true })
    return () => {
      window.removeEventListener('scroll', alBajar)
    }
  }, [])

  useEffect(() => {
    function afuera(evento) {
      if (cabecera.current?.contains(evento.target)) return
      setMenu(false)
    }
    function alTecla(evento) {
      if (evento.key !== 'Escape') return
      setMenu(false)
    }
    document.addEventListener('mousedown', afuera)
    window.addEventListener('keydown', alTecla)
    return () => {
      document.removeEventListener('mousedown', afuera)
      window.removeEventListener('keydown', alTecla)
    }
  }, [])

  function cerrar() {
    setMenu(false)
  }

  return (
    <div className="portada">
      <header ref={cabecera} className={baja ? 'portada-cabecera portada-cabecera-baja' : 'portada-cabecera'}>
        <div className="portada-ancho portada-cabecera-fila">
          <Link className="portada-marca" to="/" aria-label="SafeGuard, ir al inicio" onClick={cerrar}>
            <Marca />
            <span>
              Safe<span>Guard</span>
            </span>
          </Link>
          <nav
            className={menu ? 'portada-nav portada-nav-abierta' : 'portada-nav'}
            id="nav-principal"
            aria-label="Secciones"
          >
            <Link to="/personas" onClick={cerrar}>SafeLink</Link>
            <Link to="/empresas" onClick={cerrar}>PhishGuard</Link>
            <Link to="/empresas#precios" onClick={cerrar}>Precios</Link>
            <Link to="/contacto" onClick={cerrar}>Contacto</Link>
            <Link className="portada-boton portada-boton-menu" to={destino} onClick={cerrar}>
              {etiqueta}
            </Link>
          </nav>
          <div className="portada-acciones">
            <Link className="portada-boton portada-boton-ingresar" to={destino}>
              {etiqueta}
              <IconoChico nombre="flecha" className="portada-flecha" />
            </Link>
            <TemaControl icono />
            <button
              type="button"
              className="portada-hamburguesa"
              aria-label={menu ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menu}
              aria-controls="nav-principal"
              onClick={() => setMenu((abierto) => !abierto)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="portada-hero portada-hero-buscador">
          <div className="portada-ancho portada-hero-centro">
            <p className="portada-hero-eti">SafeLink · Gratis · Sin registrarte</p>
            <h1>¿Te llegó algo raro? Revisalo antes de abrirlo.</h1>
            <p className="portada-hero-sub">
              Pegá el enlace que te mandaron. Te decimos con un color si parece un engaño y por qué, antes de que lo abras.
            </p>
            <BuscadorPortada />
            <ul className="portada-leyenda" aria-label="Qué significa cada color">
              {semaforo.map(([nivel, titulo, texto]) => (
                <li key={nivel} className={`portada-leyenda-${nivel}`}>
                  <strong>{titulo}</strong> {texto}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="portada-ancho portada-cuerpo">
          <section aria-labelledby="portada-donde">
            <div className="portada-titulo-fila">
              <h2 id="portada-donde">Usalo donde estés</h2>
              <Link className="portada-enlace" to="/personas">
                Todo sobre SafeLink
                <IconoChico nombre="flecha" className="portada-flecha" />
              </Link>
            </div>
            <div className="portada-lugares">
              <article className="portada-lugar">
                <IconoChico nombre="web" className="portada-lugar-icono" />
                <h3>En la web</h3>
                <p>Lo que hiciste arriba. Con una cuenta gratis, además guardás lo que revisás y le preguntás a Faro por qué dio ese color.</p>
                <Link className="portada-lugar-accion" to={sesion ? '/panel?app=safelink' : '/ingresar'}>
                  {sesion ? 'Ir a SafeLink' : 'Crear mi cuenta gratis'}
                </Link>
              </article>
              <article className="portada-lugar">
                <IconoChico nombre="celular" className="portada-lugar-icono" />
                <h3>En el celular</h3>
                <p>La app para Android lee QR con la cámara y revisa lo que le compartís desde WhatsApp.</p>
                <a className="portada-lugar-accion" href={apk} download>
                  Bajar la app
                </a>
              </article>
              <article className="portada-lugar">
                <IconoChico nombre="chrome" className="portada-lugar-icono" />
                <h3>En Chrome</h3>
                <p>La extensión pone un color en la página que estás viendo y en los resultados de Google. Avisa, no bloquea.</p>
                <Link className="portada-lugar-accion" to="/personas#instalar">
                  Instalar la extensión
                </Link>
              </article>
            </div>
          </section>

          <CarruselEstafas />

          <section className="portada-criterio" aria-labelledby="portada-criterio">
            <div className="portada-criterio-texto">
              <h2 id="portada-criterio">Cómo decidimos el color</h2>
              <p>
                Lo que pegás en esta página no se guarda. Ningún detector acierta siempre: si algo te pide plata o claves con
                apuro, desconfiá aunque dé verde. <Link to="/privacidad">Qué datos guardamos</Link>.
              </p>
            </div>
            <dl className="portada-criterios">
              {criterios.map((item) => (
                <div key={item.titulo} className="portada-criterio-item">
                  <dt>
                    <span className="portada-cifra">{item.cifra}</span>
                    {item.titulo}
                  </dt>
                  <dd>{item.texto}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <section className="portada-pg" aria-labelledby="portada-pg">
          <div className="portada-ancho portada-pg-grilla">
            <div>
              <p className="portada-pg-eti">PhishGuard · Para empresas y escuelas · Desde {desde} por persona</p>
              <h2 id="portada-pg">¿Tenés un equipo a cargo?</h2>
              <p className="portada-pg-texto">
                Le mandamos a tu equipo correos de práctica que imitan estafas reales. Si alguien cae, ve en el momento qué
                tenía que mirar, sin retos. Vos ves en un tablero quién necesita reforzar.
              </p>
              <div className="portada-pg-acciones">
                <Link className="portada-pg-boton" to="/empresas">
                  Conocer PhishGuard
                  <IconoChico nombre="flecha" className="portada-flecha" />
                </Link>
                <Link className="portada-pg-sec" to="/empresas#precios">
                  Ver precios
                </Link>
              </div>
            </div>
            <ol className="portada-pg-pasos">
              {pasosCampana.map((paso, i) => (
                <li key={paso.titulo}>
                  <span className="portada-pg-numero">{String(i + 1).padStart(2, '0')}</span>
                  <span>
                    <strong>{paso.titulo}</strong>
                    {paso.texto}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="portada-pie">
        <div className="portada-ancho portada-pie-grilla">
          <div>
            <Link className="portada-marca portada-marca-pie" to="/" aria-label="SafeGuard, ir al inicio">
              <Marca />
              <span>
                Safe<span>Guard</span>
              </span>
            </Link>
            <p>SafeGuard te ayuda a reconocer los engaños antes de hacer clic.</p>
          </div>
          <nav aria-label="Productos">
            <h2>Productos</h2>
            <Link to="/empresas">PhishGuard</Link>
            <Link to="/personas">SafeLink</Link>
            <Link to="/personas#instalar">Extensión de Chrome</Link>
          </nav>
          <nav aria-label="Cuenta">
            <h2>Cuenta</h2>
            <Link to={destino}>{etiqueta}</Link>
            <Link to="/empresas#precios">Precios</Link>
            <Link to="/contacto">Contacto</Link>
          </nav>
          <nav aria-label="Legales">
            <h2>Legales</h2>
            <Link to="/terminos">Términos y condiciones</Link>
            <Link to="/privacidad">Privacidad</Link>
          </nav>
        </div>
        <div className="portada-ancho portada-pie-final">
          <small>© 2026 SafeGuard</small>
          <p className="portada-pie-lema">Antes de hacer clic, SafeGuard. Personas atentas, organizaciones protegidas.</p>
        </div>
      </footer>
    </div>
  )
}

export default Landing
