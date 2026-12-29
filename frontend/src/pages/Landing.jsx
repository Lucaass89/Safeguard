import { Buildings } from '@phosphor-icons/react/dist/csr/Buildings'
import { Eye } from '@phosphor-icons/react/dist/csr/Eye'
import { LockKey } from '@phosphor-icons/react/dist/csr/LockKey'
import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin'
import { UsersThree } from '@phosphor-icons/react/dist/csr/UsersThree'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import CajaPublica from '../components/CajaPublica.jsx'
import ConoceAFaro from '../components/ConoceAFaro.jsx'
import FaroPersonaje from '../components/FaroPersonaje.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import Logo from '../components/Logo.jsx'
import Cabecera from '../components/Cabecera.jsx'
import { HISTORIA_EQUIPO, hayEquipo, iniciales, nombresEnFrase, personasDelEquipo } from '../lib/equipo.js'
import { useLugar } from '../lib/useLugar.js'
import { useSesion } from '../lib/useSesion.js'
import { DIAS_DE_PILOTO, PERSONAS_DE_PILOTO } from '../lib/pedidoPiloto.js'
import marcas from '../data/marcas.json'
import './Portada.css'

const TRAZOS = {
  flecha: ['M5 12h14', 'm13 6 6 6-6 6'],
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

const PILARES = [
  {
    icono: Eye,
    titulo: 'Claridad inmediata',
    texto: 'Un color y una frase que se entiende: verde, amarillo o rojo, con el motivo en palabras simples. Nada de reportes técnicos.',
  },
  {
    icono: LockKey,
    titulo: 'Privacidad por diseño',
    texto: 'Sin cuenta, lo que revisás no se guarda. Con tu cuenta es solo tuyo y lo borrás cuando quieras. En las simulaciones no hay retos ni escraches.',
  },
  {
    icono: MapPin,
    titulo: 'Hecho para nuestra realidad',
    texto: `Conocemos los engaños de acá: ${marcas.marcas.length} marcas vigiladas entre bancos, billeteras, correos, ARCA y ANSES, y estafas que circulan hoy en Argentina.`,
  },
]

function movimientoReducido() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

function Landing() {
  const { sesion } = useSesion()
  const [animoHero, setAnimoHero] = useState(() => (movimientoReducido() ? 'alerta' : 'dudando'))

  useEffect(() => {
    if (movimientoReducido()) return undefined
    const reloj = window.setTimeout(() => setAnimoHero('alerta'), 3100)
    return () => window.clearTimeout(reloj)
  }, [])
  useLugar()
  const destino = sesion ? '/panel' : '/ingresar'
  const etiqueta = sesion ? 'Mi panel' : 'Ingresar'

  return (
    <div className="sgp">
      <Cabecera
        publico
        conSesion={Boolean(sesion)}
        cuenta={
          sesion ? (
            <Link className="sg-boton sg-boton-chico" to="/panel">
              Mi panel
            </Link>
          ) : null
        }
      />

      <main>
        <section className="sgp-hero" aria-labelledby="sgp-titulo">
          <div className="sgp-hero-puntos" aria-hidden="true" />
          <div className="sgp-ancho sgp-hero-grilla">
            <div className="sgp-hero-texto">
              <p className="sgp-eti sg-chip">
                <MapPin weight="duotone" aria-hidden="true" />
                Prevención de estafas digitales<span className="sgp-eti-extra"> · Hecho en Argentina</span>
              </p>
              <h1 id="sgp-titulo">Frenamos la estafa antes del clic.</h1>
              <p className="sgp-hero-sub">
                Pegá lo que te llegó por WhatsApp, SMS o correo y te decimos con un color si parece un engaño, y por qué.
              </p>
              <div className="sgp-hero-caja">
                <CajaPublica pregunta="¿Qué te llegó?" />
                <p className="sgp-hero-nota">
                  {sesion ? 'Lo que revisás queda en tu historial.' : 'Gratis y sin cuenta. Lo que revisás no se guarda.'}{' '}
                  <Link to="/personas">Cómo funciona SafeLink</Link>
                </p>
              </div>
              <p className="sgp-hero-empresas">
                ¿Es para tu empresa o colegio?
                <Link className="sg-boton-sec sgp-boton-cian" to="/empresas">
                  Conocer PhishGuard <Icono nombre="flecha" className="sgp-flecha" />
                </Link>
              </p>
            </div>
            <div className="sgp-escena" aria-hidden="true">
              <div className="sgp-escena-brillo" />
              <Logo className="sgp-escena-barras" />
              <div className="sgp-cristal">
                <div className="sgp-haz" />
                <div className="sgp-cristal-cabeza">
                  <span className="sgp-cristal-avatar">+54</span>
                  <span className="sgp-cristal-quien">
                    <strong>Número desconocido</strong>
                    <span>WhatsApp · hace 2 min</span>
                  </span>
                  <span className="sgp-cristal-chip">SafeLink</span>
                </div>
                <p className="sgp-cristal-globo">
                  ¡Hola! Tu envío quedó retenido en la aduana.{' '}
                  <span className="sgp-trampa" style={{ '--orden': 0 }}>
                    Si no pagás hoy, se{' '}
                    <span className="sgp-trampa-junta" data-numero="1">
                      devuelve.
                    </span>
                  </span>{' '}
                  El arancel es de{' '}
                  <span className="sgp-trampa sgp-trampa-junta" data-numero="2" style={{ '--orden': 1 }}>
                    $2.350
                  </span>{' '}
                  y se paga acá:{' '}
                  <span className="sgp-trampa sgp-trampa-enlace sgp-trampa-junta" data-numero="3" style={{ '--orden': 2 }}>
                    envios-retenidos-ar.top/pago
                  </span>
                </p>
                <ol className="sgp-notas">
                  <li>te apura</li>
                  <li>te pide plata</li>
                  <li>no es la web del correo</li>
                </ol>
                <p className="sgp-veredicto">
                  <span className="sgp-veredicto-luz" />
                  Rojo · No lo abras
                </p>
              </div>
              <div className="sgp-faro">
                <div className="sgp-faro-haz" />
                <FaroPersonaje sinLuz animo={animoHero} brazos="senala" />
              </div>
              <div className="sgp-mini">
                <svg className="sgp-mini-anillo" viewBox="0 0 48 48">
                  <circle cx="24" cy="24" r="20" className="sgp-mini-pista" />
                  <circle cx="24" cy="24" r="20" className="sgp-mini-valor" pathLength="100" strokeDasharray="92 100" />
                </svg>
                <span className="sgp-mini-texto">
                  <span className="sgp-mini-eti">PhishGuard</span>
                  <strong>Simulación de equipo</strong>
                  <span className="sgp-mini-cifra">92 % no tocó el enlace</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="sgp-seccion" aria-labelledby="sgp-quienes">
          <div className="sgp-ancho">
            <h2 id="sgp-quienes" className="sgp-titulo-seccion">
              Para quién es
            </h2>
            <div className="sgp-publicos">
              <article className="sgp-publico sgp-publico-sl">
                <div className="sgp-publico-vista" aria-hidden="true">
                  <div className="sgp-familia">
                    <div className="sgp-familia-cabeza">
                      <span className="sgp-familia-caras">
                        <span className="sgp-cara sgp-cara-a">M</span>
                        <span className="sgp-cara sgp-cara-b">L</span>
                        <span className="sgp-cara sgp-cara-c">J</span>
                      </span>
                      <span>
                        <strong>Familia</strong>
                        <small>Abu Marta, Lucía, Juan</small>
                      </span>
                    </div>
                    <div className="sgp-familia-chat">
                      <p className="sgp-burbuja">
                        <span className="sgp-burbuja-quien">Abu Marta</span>
                        <span className="sgp-reenviado">Reenviado</span>
                        ANSES te regala $85.000 por el aguinaldo. Anotate hoy acá: anses-aguinaldo.top
                      </p>
                      <p className="sgp-burbuja">¿Esto es verdad, chicos?</p>
                      <p className="sgp-burbuja sgp-burbuja-vos">
                        ¡No lo abras, abu! Lo revisé con SafeLink:
                        <span className="sgp-burbuja-veredicto">
                          <span className="sgp-veredicto-luz" />
                          Rojo · No es la web de ANSES
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="sgp-publico-texto">
                  <p className="sgp-eti sgp-eti-sl">
                    <UsersThree weight="duotone" aria-hidden="true" />
                    Personas y familias
                  </p>
                  <h3>Prevención de todos los días, sin configurar nada.</h3>
                  <p>
                    Pegás, compartís o escaneás lo que te llegó y en segundos sabés si conviene abrirlo. Gratis, en la
                    web, en Android y en Chrome. También podés cuidar a un familiar y recibir un aviso si guarda algo que
                    da rojo.
                  </p>
                  <Link className="sg-enlace" to="/personas">
                    Ver cómo funciona SafeLink <Icono nombre="flecha" className="sgp-flecha" />
                  </Link>
                </div>
              </article>
              <article className="sgp-publico sgp-publico-pg">
                <div className="sgp-publico-vista" aria-hidden="true">
                  <div className="sgp-bandeja">
                    <div className="sgp-bandeja-barra">
                      <span />
                      <span />
                      <span />
                      <strong>Bandeja de entrada</strong>
                    </div>
                    <ul className="sgp-bandeja-lista">
                      <li className="sgp-bandeja-sim">
                        <span className="sgp-cara sgp-cara-pg">RH</span>
                        <span className="sgp-bandeja-texto">
                          <strong>Recursos Humanos</strong>
                          <span>Tu recibo de sueldo ya está disponible</span>
                        </span>
                        <span className="sgp-bandeja-chip">Simulación</span>
                      </li>
                      <li>
                        <span className="sgp-cara sgp-cara-b">PV</span>
                        <span className="sgp-bandeja-texto">
                          <strong>Proveedores</strong>
                          <span>Factura de noviembre</span>
                        </span>
                      </li>
                      <li>
                        <span className="sgp-cara sgp-cara-c">DI</span>
                        <span className="sgp-bandeja-texto">
                          <strong>Dirección</strong>
                          <span>Reunión del lunes a las 10</span>
                        </span>
                      </li>
                    </ul>
                  </div>
                  <div className="sgp-equipo-flota">
                    <span className="sgp-equipo-caras">
                      <span className="sgp-cara sgp-cara-pg">A</span>
                      <span className="sgp-cara sgp-cara-a">C</span>
                      <span className="sgp-cara sgp-cara-cayo">M</span>
                      <span className="sgp-cara sgp-cara-mas">+21</span>
                    </span>
                    <span>
                      <strong>21 de 24 no tocaron el enlace</strong>
                      <small>Los otros 3 ya vieron la explicación</small>
                    </span>
                  </div>
                </div>
                <div className="sgp-publico-texto">
                  <p className="sgp-eti sgp-eti-pg">
                    <Buildings weight="duotone" aria-hidden="true" />
                    Empresas, PyMEs y colegios
                  </p>
                  <h3>Entrenamiento práctico y medición real del equipo.</h3>
                  <p>
                    Mensajes de práctica que imitan estafas reales. Quien cae ve en el momento qué tenía que mirar, sin
                    sanciones, y vos ves quién necesita reforzar. Empezás con un piloto gratis de {DIAS_DE_PILOTO} días
                    para hasta {PERSONAS_DE_PILOTO} personas.
                  </p>
                  <div className="sgp-publico-enlaces">
                    <Link className="sg-enlace sgp-enlace-pg" to="/empresas">
                      Ver cómo funciona PhishGuard <Icono nombre="flecha" className="sgp-flecha" />
                    </Link>
                    <Link className="sg-enlace sgp-enlace-pg" to="/empresas#precios">
                      Ver precios
                    </Link>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <ConoceAFaro />

        <section className="sgp-seccion sgp-enfoque" id="enfoque" aria-labelledby="sgp-enfoque">
          <div className="sgp-ancho">
            <div className="sgp-enfoque-cabeza">
              <h2 id="sgp-enfoque" className="sgp-titulo-seccion">
                La seguridad tiene que entenderse para funcionar.
              </h2>
            </div>
            <ul className="sgp-pilares">
              {PILARES.map((pilar) => (
                <li key={pilar.titulo}>
                  <IconoDuo icono={pilar.icono} tamano="grande" className="sgp-pilar-icono" />
                  <h3>{pilar.titulo}</h3>
                  <p>{pilar.texto}</p>
                </li>
              ))}
            </ul>
            <p className="sgp-nota">
              El color lo decide un detector propio con datos públicos de cada sitio, los 50.000 más visitados según Tranco y la
              lista de estafas de OpenPhish, que sumamos cada seis horas. Ningún detector acierta siempre: si algo te pide
              plata o claves con apuro, desconfiá aunque dé verde. <Link to="/privacidad">Qué datos guardamos</Link>.
            </p>
          </div>
        </section>

        {hayEquipo() ? (
          <section className="sgp-seccion sgp-equipo" aria-labelledby="sgp-equipo-titulo">
            <div className="sgp-ancho sgp-equipo-grilla">
              <div className="sgp-equipo-texto">
                <h2 id="sgp-equipo-titulo" className="sgp-titulo-seccion">
                  Quiénes estamos
                </h2>
                <p>
                  Somos {nombresEnFrase()}. {HISTORIA_EQUIPO}
                </p>
                <Link className="sg-enlace" to="/contacto">
                  Escribinos <Icono nombre="flecha" className="sgp-flecha" />
                </Link>
              </div>
              <ul className="sgp-equipo-lista">
                {personasDelEquipo().map((persona) => (
                  <li key={persona.nombre}>
                    <span className="sgp-equipo-avatar" aria-hidden="true">
                      {iniciales(persona.nombre)}
                    </span>
                    <strong>{persona.nombre}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

      </main>

      <footer className="sgp-pie">
        <div className="sgp-ancho">
          <p className="sgp-pie-aviso">
            <span className="sgp-pie-faro" aria-hidden="true">
              <FaroPersonaje cara animo="alerta" />
            </span>
            <span>
              <strong>Nunca te vamos a pedir claves ni códigos.</strong> Ni por correo, ni por WhatsApp, ni por teléfono. Si
              alguien te los pide en nombre de SafeGuard, es un engaño.
            </span>
          </p>
        </div>
        <div className="sgp-ancho sgp-pie-grilla">
          <div className="sgp-pie-marca">
            <Link className="cab-marca" to="/" aria-label="SafeGuard, ir al inicio">
              <Logo className="cab-escudo" />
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
            <Link to="/#enfoque">Enfoque</Link>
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
          <small>© {new Date().getFullYear()} SafeGuard</small>
          <p>Hecho en Argentina.</p>
        </div>
      </footer>
    </div>
  )
}

export default Landing
