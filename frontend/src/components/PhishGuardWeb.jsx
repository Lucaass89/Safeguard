import { Link } from 'react-router'
import { Embudo } from './AnalisisEquipo.jsx'
import CifraQueCuenta from './CifraQueCuenta.jsx'
import { nivelDeCalor } from '../lib/analisisEquipo.js'
import {
  areasParaReforzar,
  campanasHechas,
  fraseCampana,
  pasoActual,
  pasosPhishguard,
  textoDiferencia,
  ultimaCampana,
} from '../lib/resumenPhishguard.js'
import './PhishGuardWeb.css'

const FECHA = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' })
const CANALES = { correo: 'Correo', email: 'Correo', whatsapp: 'WhatsApp', sms: 'SMS' }

const TRAZOS = {
  empresa: ['M4.5 20.5V7.2L12 4l7.5 3.2v13.3', 'M4.5 20.5h15', 'M9.5 20.5v-4h5v4'],
  campanas: ['M4.5 11.5 20 5l-5.8 14.2-2.6-6.1L4.5 11.5Z', 'M11.6 13.1 20 5'],
  tablero: ['M4 19.5h16', 'M7.5 19.5v-6.5', 'M12 19.5V7', 'M16.5 19.5v-4'],
  informe: ['M6.5 3.5h11v17h-11z', 'M9 8h6M9 11.5h6M9 15h4'],
  tilde: ['m6 12.5 4 4L18 8'],
  ir: ['M5 12h14', 'm13 6 6 6-6 6'],
  mas: ['M12 5v14', 'M5 12h14'],
}

function Icono({ nombre, tam = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={tam} height={tam} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TRAZOS[nombre].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

function Anillo({ porcentaje, diferencia, reciente }) {
  const radio = 17
  const largo = 2 * Math.PI * radio
  const cambio = textoDiferencia(diferencia, reciente)
  return (
    <div className="pgw-anillo">
      <div className="pgw-anillo-circulo">
        <svg viewBox="0 0 42 42" aria-hidden="true">
          <defs>
            <linearGradient id="pgw-anillo-degradado" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--pgw-anillo-0, #2ad4ee)' }} />
              <stop offset="1" style={{ stopColor: 'var(--sg-primario)' }} />
            </linearGradient>
          </defs>
          <circle cx="21" cy="21" r={radio} className="pgw-anillo-fondo" />
          <circle
            cx="21"
            cy="21"
            r={radio}
            className="pgw-anillo-valor"
            style={{ '--lleno': (largo * porcentaje) / 100, '--largo': largo }}
          />
        </svg>
        <div className="pgw-anillo-centro">
          <strong>
            <CifraQueCuenta valor={porcentaje} duracion={1100} /> %
          </strong>
          <span>tocó el enlace en la última campaña</span>
        </div>
      </div>
      {cambio ? <p className={`pgw-cambio pgw-cambio-${cambio.tono}`}>{cambio.texto}</p> : null}
    </div>
  )
}

function PhishGuardWeb({ tablero, pendientes = [], vigencia = null }) {
  const sinDatos = !tablero
  const enPausa = vigencia?.estado === 'terminado'
  const ultima = ultimaCampana(tablero)
  const areas = areasParaReforzar(tablero).slice(0, 5)
  const pasos = pasosPhishguard(tablero)
  const actual = pasoActual(pasos)
  const nombre = tablero?.organizacion?.nombre_empresa
  const personas = tablero?.empleados?.length ?? 0
  const cantidadAreas = new Set((tablero?.empleados ?? []).map((persona) => persona.departamento || 'General')).size
  const campanas = campanasHechas(tablero)

  const accesos = [
    { to: '/panel/empresa', icono: 'empresa', titulo: 'Tu empresa', nota: sinDatos ? 'Personas y áreas' : `${personas === 1 ? '1 persona' : `${personas} personas`} · ${cantidadAreas === 1 ? '1 área' : `${cantidadAreas} áreas`}` },
    { to: '/panel/campanas', icono: 'campanas', titulo: 'Campañas', nota: enPausa ? 'En pausa' : sinDatos ? 'Armá una simulación' : campanas === 1 ? '1 hecha' : `${campanas} hechas` },
    { to: '/panel/tablero', icono: 'tablero', titulo: 'Tablero', nota: 'Por área y por mes' },
    { to: '/panel/informe', icono: 'informe', titulo: 'Informe', nota: 'Para guardar, sin sancionar' },
  ]

  return (
    <div className="pgw">
      <section className="pgw-hero" aria-labelledby="pgw-titulo">
        <div className="pgw-hero-adentro">
          <div className="pgw-hero-grilla">
            <div>
              <p className="pgw-eti">PhishGuard{nombre ? ` · ${nombre}` : ''}</p>
              <h1 id="pgw-titulo">Tu equipo</h1>
              <p className="pgw-lead">
                {sinDatos
                  ? 'Para ver cómo viene tu equipo, entrá a cualquier sección.'
                  : fraseCampana(ultima)}
              </p>
              <div className="pgw-botones">
                {enPausa ? null : (
                  <Link className="pgw-boton" to="/panel/campanas">
                    <Icono nombre="mas" tam={18} />
                    Nueva campaña
                  </Link>
                )}
                <Link className={enPausa ? 'pgw-boton' : 'pgw-boton-sec'} to="/panel/tablero">
                  Ver el tablero
                </Link>
                <Link className="pgw-boton-sec" to="/panel/informe">
                  Informe
                </Link>
              </div>
            </div>
            {ultima ? <Anillo porcentaje={ultima.porcentaje} diferencia={ultima.diferencia} reciente={ultima.reciente} /> : null}
          </div>
        </div>
      </section>

      <div className="pgw-cuerpo">
        {!sinDatos ? (
          <section className="pgw-tarjeta pgw-pendientes" aria-labelledby="pgw-pendientes">
            <div className="pgw-cabeza">
              <h2 id="pgw-pendientes">Para hacer hoy</h2>
              {pendientes.length > 1 ? <small>Lo más urgente, primero</small> : null}
            </div>
            {pendientes.length > 0 ? (
              <ul className="pgw-pendientes-lista">
                {pendientes.map((item) => (
                  <li key={item.id} className={item.tono === 'urgente' ? 'pgw-pendiente pgw-pendiente-urgente' : 'pgw-pendiente'}>
                    <span className="pgw-casilla" aria-hidden="true" />
                    <p className="pgw-pendiente-texto">
                      {item.tono === 'urgente' ? <span className="pgw-urgente">Urgente</span> : null}
                      {item.texto}
                    </p>
                    <Link className="pgw-pendiente-boton" to={item.to} state={item.estado}>
                      {item.accion}
                      <Icono nombre="ir" tam={16} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pgw-al-dia">
                <span className="pgw-casilla pgw-casilla-hecha" aria-hidden="true">
                  <Icono nombre="tilde" tam={18} />
                </span>
                Nada pendiente: tu equipo está al día.
              </p>
            )}
          </section>
        ) : null}

        {!sinDatos ? (
          <ol className="pgw-pasos" aria-label="Tu plan de entrenamiento">
            {pasos.map((paso, indice) => (
              <li key={paso.id} className={paso.hecho ? 'pgw-paso pgw-paso-hecho' : indice === actual ? 'pgw-paso pgw-paso-actual' : 'pgw-paso'}>
                <Link to={paso.to} state={paso.estado}>
                  <span className="pgw-paso-marca" aria-hidden="true">
                    {paso.hecho ? <Icono nombre="tilde" tam={16} /> : indice + 1}
                  </span>
                  <span>
                    <strong>{paso.titulo}</strong>
                    <small>{paso.detalle}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : null}

        {ultima ? (
          <div className="pgw-dos">
            <section className="pgw-tarjeta" aria-labelledby="pgw-ultima">
              <div className="pgw-cabeza">
                <h2 id="pgw-ultima">Última campaña</h2>
                <small>
                  «{ultima.nombre}» · {FECHA.format(new Date(ultima.fecha))} · {CANALES[ultima.canal] ?? ultima.canal}
                </small>
              </div>
              <Embudo campana={ultima} />
            </section>
            <section className="pgw-tarjeta" aria-labelledby="pgw-areas">
              <div className="pgw-cabeza">
                <h2 id="pgw-areas">Áreas para reforzar</h2>
                <small>Según el último resultado de cada persona</small>
              </div>
              <ul className="pgw-calor">
                {areas.map((area) => (
                  <li key={area.area} className={`pgw-calor-celda ae-calor-${nivelDeCalor(area.porcentaje)}`}>
                    <span className="pgw-calor-area">{area.area}</span>
                    <strong>{area.porcentaje} %</strong>
                    <small>
                      {area.cayo} de {area.evaluadas}
                    </small>
                    {area.reforzar ? <span className="pgw-calor-reforzar">Reforzar</span> : null}
                  </li>
                ))}
              </ul>
              <p className="pgw-calor-nota">Más rojo, más gente cayó la última vez.</p>
            </section>
          </div>
        ) : null}

        <nav className="pgw-accesos" aria-label="Secciones de PhishGuard">
          {accesos.map((acceso) => (
            <Link key={acceso.to} className="pgw-acceso" to={acceso.to}>
              <span className="pgw-acceso-icono">
                <Icono nombre={acceso.icono} />
              </span>
              <span className="pgw-acceso-texto">
                <strong>{acceso.titulo}</strong>
                <small>{acceso.nota}</small>
              </span>
              <span className="pgw-acceso-ir">
                <Icono nombre="ir" tam={18} />
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  )
}

export default PhishGuardWeb
