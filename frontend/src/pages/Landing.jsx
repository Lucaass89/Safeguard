import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import Logo from '../components/Logo.jsx'
import TemaControl from '../components/TemaControl.jsx'
import { useSesion } from '../lib/useSesion.js'
import { formatoUsd, TRAMOS } from '../lib/precioPhishguard.js'
import marcas from '../data/marcas.json'
import './Portada.css'

const TRAZOS = {
  flecha: ['M5 12h14', 'm13 6 6 6-6 6'],
  claridad: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z', 'm8.5 12.2 2.4 2.4 4.6-5'],
  privacidad: ['M12 3.5 5 6.5v5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9v-5z', 'M9.5 12.5h5v3.5h-5z', 'M10.5 12.5v-1.3a1.5 1.5 0 0 1 3 0v1.3'],
  region: ['M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z', 'M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'],
  persona: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  equipo: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', 'M2.5 20a6.5 6.5 0 0 1 13 0', 'M16 4.3a3.5 3.5 0 0 1 0 6.4', 'M18.5 14a6.5 6.5 0 0 1 3 6'],
}

function Icono({ nombre, className = 'sgp-icono' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TRAZOS[nombre].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

const desde = formatoUsd(TRAMOS[TRAMOS.length - 1].centavos / 100)

const PILARES = [
  {
    icono: 'claridad',
    titulo: 'Claridad inmediata',
    texto: 'Un color y una frase que se entiende: verde, amarillo o rojo, con el motivo en palabras simples. Nada de reportes técnicos.',
  },
  {
    icono: 'privacidad',
    titulo: 'Privacidad por diseño',
    texto: 'El primer chequeo de un enlace no se guarda. Con tu cuenta, lo que revisás es solo tuyo y lo borrás cuando quieras. En las simulaciones no hay retos ni escraches.',
  },
  {
    icono: 'region',
    titulo: 'Hecho para nuestra realidad',
    texto: `Conocemos los engaños de acá: ${marcas.marcas.length} marcas vigiladas entre bancos, billeteras, correos, ARCA y ANSES, y estafas que circulan hoy en Argentina.`,
  },
]

const DATOS = [
  [String(marcas.marcas.length), 'marcas vigiladas'],
  ['50.000', 'sitios conocidos que no te asustan de más'],
  ['6 h', 'cada cuánto sumamos listas públicas de estafas'],
]

const EJEMPLO_SAFELINK = [
  ['rojo', 'mercadolibre-pagos-verificar.com', 'Usa el nombre de Mercado Libre en un dominio que no es el oficial.'],
  ['amarillo', 'promo-cuotas.store/ahora', 'Dominio creado hace pocos días.'],
  ['verde', 'www.argentina.gob.ar', 'No vimos nada raro en la dirección.'],
]

const EJEMPLO_AREAS = [
  ['Administración', 42],
  ['Ventas', 31],
  ['Depósito', 18],
  ['Dirección', 9],
]

function Landing() {
  const { sesion } = useSesion()
  const { hash } = useLocation()
  const cabecera = useRef(null)
  const [menu, setMenu] = useState(false)
  const [baja, setBaja] = useState(false)
  const destino = sesion ? '/panel' : '/ingresar'
  const etiqueta = sesion ? 'Mi panel' : 'Ingresar'

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    const previo = meta?.getAttribute('content')

    function pintar() {
      const claro = document.documentElement.dataset.tema !== 'oscuro'
      meta?.setAttribute('content', claro ? '#f8fafc' : '#071120')
    }

    pintar()
    window.addEventListener('sg-tema', pintar)
    return () => {
      window.removeEventListener('sg-tema', pintar)
      if (previo) meta?.setAttribute('content', previo)
    }
  }, [])

  useEffect(() => {
    const id = hash.startsWith('#') ? decodeURIComponent(hash.slice(1)) : ''
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [hash])

  useEffect(() => {
    function alBajar() {
      setBaja(window.scrollY > 8)
    }
    alBajar()
    window.addEventListener('scroll', alBajar, { passive: true })
    return () => window.removeEventListener('scroll', alBajar)
  }, [])

  useEffect(() => {
    function afuera(evento) {
      if (cabecera.current?.contains(evento.target)) return
      setMenu(false)
    }
    function alTecla(evento) {
      if (evento.key === 'Escape') setMenu(false)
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
    <div className="sgp">
      <header ref={cabecera} className={baja ? 'portada-cabecera portada-cabecera-baja sgp-cabecera' : 'portada-cabecera sgp-cabecera'}>
        <div className="sgp-ancho sgp-cabecera-fila">
          <Link className="sgp-marca" to="/" aria-label="SafeGuard, ir al inicio" onClick={cerrar}>
            <Logo className="sgp-escudo" />
            <span>SafeGuard</span>
          </Link>
          <nav className={menu ? 'sgp-nav sgp-nav-abierta' : 'sgp-nav'} id="nav-principal" aria-label="Secciones">
            <a href="#enfoque" onClick={cerrar}>Enfoque</a>
            <Link to="/personas" onClick={cerrar}>SafeLink</Link>
            <Link to="/empresas" onClick={cerrar}>PhishGuard</Link>
            <Link to="/empresas#precios" onClick={cerrar}>Precios</Link>
            <Link to="/contacto" onClick={cerrar}>Contacto</Link>
            <Link className="sg-boton sgp-nav-ingresar" to={destino} onClick={cerrar}>
              {etiqueta}
            </Link>
          </nav>
          <div className="sgp-acciones">
            <TemaControl icono />
            <Link className="sg-boton sg-boton-chico sgp-ingresar" to={destino}>
              {etiqueta}
            </Link>
            <button
              type="button"
              className="sgp-hamburguesa"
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
        <section className="sgp-hero" aria-labelledby="sgp-titulo">
          <div className="sgp-hero-brillo" aria-hidden="true" />
          <div className="sgp-ancho sgp-hero-grilla">
            <div className="sgp-hero-texto">
              <p className="sgp-eti">Prevención de estafas digitales · Hecho en Argentina</p>
              <h1 id="sgp-titulo">Frenamos la estafa antes del clic.</h1>
              <p className="sgp-hero-sub">
                SafeGuard ayuda a personas y organizaciones a reconocer los engaños que llegan por WhatsApp, correo, SMS o
                la web. Te decimos con un color si algo es peligroso y por qué, en palabras simples.
              </p>
            </div>
            <div className="sgp-caminos">
              <Link className="sgp-camino sgp-camino-sl" to="/personas">
                <span className="sgp-camino-para">
                  <Icono nombre="persona" />
                  Para personas
                </span>
                <strong>Conocer SafeLink</strong>
                <span className="sgp-camino-texto">Revisá enlaces, QR, PDF y mensajes. Gratis.</span>
                <Icono nombre="flecha" className="sgp-camino-flecha" />
              </Link>
              <Link className="sgp-camino sgp-camino-pg" to="/empresas">
                <span className="sgp-camino-para">
                  <Icono nombre="equipo" />
                  Para organizaciones
                </span>
                <strong>Conocer PhishGuard</strong>
                <span className="sgp-camino-texto">Entrená a tu equipo con simulaciones reales.</span>
                <Icono nombre="flecha" className="sgp-camino-flecha" />
              </Link>
            </div>
          </div>
        </section>

        <section className="sgp-seccion" aria-labelledby="sgp-quienes">
          <div className="sgp-ancho">
            <h2 id="sgp-quienes" className="sgp-titulo-seccion">
              Para quién es
            </h2>
            <div className="sgp-publicos">
              <article className="sgp-publico">
                <p className="sgp-eti sgp-eti-sl">Personas y familias</p>
                <h3>Prevención de todos los días, sin configurar nada.</h3>
                <p>
                  Para lo que te llega por WhatsApp, correo o SMS y para lo que abrís navegando. Pegás, compartís o
                  escaneás, y en segundos sabés si conviene abrirlo. Gratis, en la web, en Android y en Chrome. También
                  podés cuidar a un familiar y recibir un aviso si guarda algo que da rojo.
                </p>
                <Link className="sg-enlace" to="/personas">
                  Ver cómo funciona SafeLink <Icono nombre="flecha" className="sgp-flecha" />
                </Link>
              </article>
              <article className="sgp-publico sgp-publico-pg">
                <p className="sgp-eti sgp-eti-pg">Empresas, PyMEs y colegios</p>
                <h3>Entrenamiento práctico y medición real del equipo.</h3>
                <p>
                  Correos de práctica que imitan estafas reales. Quien cae ve en el momento qué tenía que mirar, sin
                  sanciones. Vos ves quién necesita reforzar, sin instalar nada en las compus del equipo.
                </p>
                <Link className="sg-enlace sgp-enlace-pg" to="/empresas">
                  Ver cómo funciona PhishGuard <Icono nombre="flecha" className="sgp-flecha" />
                </Link>
              </article>
            </div>
          </div>
        </section>

        <section className="sgp-seccion sgp-enfoque" id="enfoque" aria-labelledby="sgp-enfoque">
          <div className="sgp-ancho">
            <div className="sgp-enfoque-cabeza">
              <p className="sgp-eti">Nuestro enfoque</p>
              <h2 id="sgp-enfoque" className="sgp-titulo-seccion">
                La seguridad tiene que entenderse para funcionar.
              </h2>
            </div>
            <ul className="sgp-pilares">
              {PILARES.map((pilar) => (
                <li key={pilar.titulo}>
                  <Icono nombre={pilar.icono} className="sgp-pilar-icono" />
                  <h3>{pilar.titulo}</h3>
                  <p>{pilar.texto}</p>
                </li>
              ))}
            </ul>
            <dl className="sgp-datos">
              {DATOS.map(([cifra, texto]) => (
                <div key={texto}>
                  <dt className="sg-cifra">{cifra}</dt>
                  <dd>{texto}</dd>
                </div>
              ))}
            </dl>
            <p className="sgp-nota">
              El color lo decide un detector propio con datos públicos del registro, los certificados y el DNS, más las listas
              de Tranco y OpenPhish. Ningún detector acierta siempre: si algo te pide plata o claves con apuro, desconfiá
              aunque dé verde. <Link to="/privacidad">Qué datos guardamos</Link>.
            </p>
          </div>
        </section>

        <section className="sgp-seccion" aria-labelledby="sgp-productos">
          <div className="sgp-ancho">
            <h2 id="sgp-productos" className="sgp-titulo-seccion">
              Dos productos, un mismo objetivo
            </h2>

            <div className="sgp-producto">
              <div className="sgp-producto-texto">
                <p className="sgp-eti sgp-eti-sl">SafeLink · Gratis</p>
                <h3>Revisá antes de abrir.</h3>
                <p>
                  Enlaces, códigos QR, PDF, correos y mensajes de WhatsApp. Devuelve un semáforo con el motivo, y Faro te
                  explica cada resultado como lo haría alguien de confianza.
                </p>
                <div className="sgp-producto-acciones">
                  <Link className="sg-boton" to="/personas">
                    Conocer SafeLink
                  </Link>
                  <Link className="sg-boton-sec" to={sesion ? '/panel?app=safelink' : '/ingresar'}>
                    {sesion ? 'Revisar algo ahora' : 'Crear cuenta gratis'}
                  </Link>
                </div>
              </div>
              <figure className="sgp-vista sgp-vista-sl" aria-label="Ejemplo de resultados de SafeLink">
                <div className="sgp-vista-barra">
                  <span className="sgp-vista-campo">Pegá lo que te llegó</span>
                  <span className="sgp-vista-boton">Revisar</span>
                </div>
                <ul className="sgp-vista-lista">
                  {EJEMPLO_SAFELINK.map(([nivel, direccion, motivo]) => (
                    <li key={direccion} className={`sgp-nivel-${nivel}`}>
                      <span className="sgp-punto" aria-hidden="true" />
                      <span>
                        <code>{direccion}</code>
                        <small>{motivo}</small>
                      </span>
                    </li>
                  ))}
                </ul>
                <figcaption>Ejemplos ilustrativos.</figcaption>
              </figure>
            </div>

            <div className="sgp-producto sgp-producto-pg">
              <div className="sgp-producto-texto">
                <p className="sgp-eti sgp-eti-pg">PhishGuard · Desde {desde} por persona</p>
                <h3>Entrená al equipo con práctica real.</h3>
                <p>
                  Armás una campaña en cuatro pasos, la mandás por correo y seguís en el tablero quién tocó el enlace, por
                  área y por campaña. Al final tenés un informe listo para compartir.
                </p>
                <div className="sgp-producto-acciones">
                  <Link className="sg-boton sg-boton-pg" to="/empresas">
                    Conocer PhishGuard
                  </Link>
                  <Link className="sg-boton-sec" to="/empresas#precios">
                    Ver precios
                  </Link>
                </div>
              </div>
              <figure className="sgp-vista sgp-vista-pg" aria-label="Ejemplo del tablero de PhishGuard">
                <div className="sgp-vista-kpis">
                  <div>
                    <span className="sg-cifra">24 %</span>
                    <small>tocó el enlace</small>
                  </div>
                  <div>
                    <span className="sg-cifra sgp-baja">−11 pts</span>
                    <small>contra la campaña anterior</small>
                  </div>
                </div>
                <ul className="sgp-barras">
                  {EJEMPLO_AREAS.map(([area, valor]) => (
                    <li key={area}>
                      <span>{area}</span>
                      <span className="sgp-barra" style={{ '--valor': `${valor}%` }} />
                      <span className="sg-cifra">{valor} %</span>
                    </li>
                  ))}
                </ul>
                <figcaption>Datos ficticios.</figcaption>
              </figure>
            </div>
          </div>
        </section>
      </main>

      <footer className="sgp-pie">
        <div className="sgp-ancho sgp-pie-grilla">
          <div className="sgp-pie-marca">
            <Link className="sgp-marca" to="/" aria-label="SafeGuard, ir al inicio">
              <Logo className="sgp-escudo" />
              <span>SafeGuard</span>
            </Link>
            <p>Prevención de estafas digitales para personas y organizaciones.</p>
          </div>
          <nav aria-label="Productos">
            <h2>Productos</h2>
            <Link to="/personas">SafeLink</Link>
            <Link to="/personas#instalar">Extensión de Chrome</Link>
            <Link to="/empresas">PhishGuard</Link>
            <Link to="/empresas#precios">Precios</Link>
          </nav>
          <nav aria-label="SafeGuard">
            <h2>SafeGuard</h2>
            <a href="#enfoque">Enfoque</a>
            <Link to="/contacto">Contacto</Link>
            <Link to={destino}>{etiqueta}</Link>
          </nav>
          <nav aria-label="Legales">
            <h2>Legales</h2>
            <Link to="/terminos">Términos y condiciones</Link>
            <Link to="/privacidad">Privacidad</Link>
          </nav>
        </div>
        <div className="sgp-ancho sgp-pie-final">
          <small>© 2026 SafeGuard</small>
          <p>Nunca te vamos a pedir claves ni códigos por mensaje.</p>
        </div>
      </footer>
    </div>
  )
}

export default Landing
