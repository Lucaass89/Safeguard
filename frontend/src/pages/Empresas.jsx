import { useState } from 'react'
import { Link } from 'react-router'
import { Buildings } from '@phosphor-icons/react/dist/csr/Buildings'
import { ChalkboardTeacher } from '@phosphor-icons/react/dist/csr/ChalkboardTeacher'
import { ChartBar } from '@phosphor-icons/react/dist/csr/ChartBar'
import { ChartLineUp } from '@phosphor-icons/react/dist/csr/ChartLineUp'
import { BellRinging } from '@phosphor-icons/react/dist/csr/BellRinging'
import { ChatsCircle } from '@phosphor-icons/react/dist/csr/ChatsCircle'
import { FileText } from '@phosphor-icons/react/dist/csr/FileText'
import { Headset } from '@phosphor-icons/react/dist/csr/Headset'
import { MagicWand } from '@phosphor-icons/react/dist/csr/MagicWand'
import { PaperPlaneTilt } from '@phosphor-icons/react/dist/csr/PaperPlaneTilt'
import { UsersThree } from '@phosphor-icons/react/dist/csr/UsersThree'
import ElegirPersonas from '../components/ElegirPersonas.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import Logo from '../components/Logo.jsx'
import Marco from '../components/Marco.jsx'
import VideoPhishGuard from '../components/VideoPhishGuard.jsx'
import { formatoTarifa, formatoUsd, MINIMO_USD, PERSONAS_POR_DEFECTO, precioPhishguard, TRAMOS } from '../lib/precioPhishguard.js'
import { pasosCampana } from '../lib/pasosCampana.js'
import './Empresas.css'

const PARA_QUIEN = ['PyMEs', 'Colegios e institutos', 'Correo, WhatsApp y SMS', 'Sin instalar nada']

const AREAS_EJEMPLO = [
  ['Administración', 38],
  ['Ventas', 24],
  ['Depósito', 12],
]

const ICONOS_PASOS = [MagicWand, PaperPlaneTilt, ChartLineUp, ChalkboardTeacher]

const incluye = [
  [ChartBar, 'Tablero', 'Qué porcentaje tocó el enlace, cómo cambia de una campaña a otra y qué áreas reforzar.'],
  [BellRinging, 'Aviso en el momento', 'Te llega un correo corto cuando alguien toca el enlace.'],
  [FileText, 'Informe', 'Quién tocó el enlace, quién se capacitó y quién mejoró. Se guarda o se imprime.'],
  [UsersThree, 'Tu equipo', 'Sumás o sacás personas de a una o con una planilla de Excel, separadas por área.'],
  [ChatsCircle, 'Mensajes listos', 'Bancos, organismos, colegios, envíos y tiendas, escritos como llegan en Argentina y con marcas ficticias.'],
  [Headset, 'Soporte en español', 'Por WhatsApp y correo, para que no te trabes en ningún paso.'],
]

const RANGOS = ['1 a 100', '101 a 300', '301 a 600', 'Más de 600']

const preguntas = [
  [
    '¿Se sanciona a quien cae?',
    'No. Es un ejercicio de capacitación: la persona ve en el momento por qué era riesgoso y a las 3 semanas recibe un refuerzo. Los resultados no se usan para sancionar.',
  ],
  [
    '¿Hay que instalar algo en las computadoras?',
    'No. Todo funciona en la web. Quien administra entra con su cuenta de SafeGuard.',
  ],
  [
    '¿Se renueva solo?',
    'No. Pagás el primer mes en un pago único con Mercado Pago, en pesos. No hay suscripción automática ni pago anual.',
  ],
  [
    '¿Qué pasa si se suma alguien al equipo?',
    'El plan tiene un margen del 10 % sobre las personas que elegiste, para sumar a alguien de último momento sin cambiar nada.',
  ],
]

function Ejemplo() {
  const porcentaje = 24
  const radio = 34
  const vuelta = 2 * Math.PI * radio
  return (
    <aside className="em-ejemplo" aria-label="Ejemplo de lo que ves en el tablero">
      <p className="em-ejemplo-eti">Así se ve tu tablero</p>
      <h2>Campaña «Aviso del banco»</h2>
      <div className="em-ejemplo-anillo">
        <svg viewBox="0 0 80 80" width="96" height="96" aria-hidden="true">
          <circle cx="40" cy="40" r={radio} className="em-anillo-fondo" />
          <circle
            cx="40"
            cy="40"
            r={radio}
            className="em-anillo-valor"
            strokeDasharray={`${(vuelta * porcentaje) / 100} ${vuelta}`}
            transform="rotate(-90 40 40)"
          />
        </svg>
        <div>
          <strong>{porcentaje} %</strong>
          <span>tocó el enlace</span>
          <span className="em-ejemplo-mejora">12 puntos menos que la campaña anterior</span>
        </div>
      </div>
      <ul className="em-ejemplo-areas">
        {AREAS_EJEMPLO.map(([area, valor]) => (
          <li key={area}>
            <span>{area}</span>
            <span className="em-barra" aria-hidden="true">
              <span style={{ width: `${valor}%` }} />
            </span>
            <b>{valor} %</b>
          </li>
        ))}
      </ul>
      <p className="em-ejemplo-nota">Ejemplo con datos ficticios</p>
    </aside>
  )
}

function Empresas() {
  const [personas, setPersonas] = useState(String(PERSONAS_POR_DEFECTO))
  const precio = precioPhishguard(personas)
  const destino = `/adquirir?personas=${precio ? precio.personas : PERSONAS_POR_DEFECTO}`

  return (
    <Marco interior>
      <div className="em">
        <section className="em-hero" aria-labelledby="em-titulo">
          <div className="em-hero-brillo" aria-hidden="true" />
          <div className="em-ancho em-hero-cuerpo">
            <div>
              <p className="em-eti sg-chip sg-chip-pg">
                <Buildings weight="duotone" aria-hidden="true" />
                PhishGuard · Para empresas e instituciones
              </p>
              <h1 id="em-titulo">Que tu equipo reconozca la estafa antes de que llegue la de verdad.</h1>
              <p className="em-sub">
                Le mandás a tu equipo un mensaje de phishing simulado. Si alguien cae, ve en el momento por qué era
                riesgoso, y vos ves en el tablero quién necesita reforzar. Sin sanciones.
              </p>
              <div className="em-acciones">
                <Link className="sg-boton sg-boton-pg" to={destino}>
                  Adquirir PhishGuard
                </Link>
                <a className="sg-boton-sec" href="#precios">
                  Ver precios
                </a>
              </div>
              <ul className="em-chips" aria-label="Para quién es">
                {PARA_QUIEN.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <Ejemplo />
          </div>
        </section>

        <section className="em-seccion" aria-labelledby="em-pasos">
          <div className="em-ancho">
            <h2 id="em-pasos" className="em-titulo">
              Una campaña, cuatro pasos
            </h2>
            <ol className="em-pasos">
              {pasosCampana.map((paso, i) => (
                <li key={paso.titulo}>
                  <IconoDuo icono={ICONOS_PASOS[i]} tono="pg" tamano="grande" />
                  <h3>{paso.titulo}</h3>
                  <p>{paso.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="precios" className="em-seccion em-seccion-alterna" aria-labelledby="em-precios-titulo">
          <div className="em-ancho em-precios">
            <div className="em-precios-texto">
              <h2 id="em-precios-titulo" className="em-titulo">
                Pagás por persona, por mes
              </h2>
              <p>
                Todas las personas pagan la tarifa del tramo en el que cae tu organización, con un mínimo de {formatoUsd(MINIMO_USD)} por
                mes. El plan cubre la cantidad que elegís, con un margen del 10 %.
              </p>
              <ul className="em-tramos">
                {RANGOS.map((rango, i) => (
                  <li key={rango} className={precio?.tramo === TRAMOS[i] ? 'em-tramo-activo' : undefined}>
                    <span>{rango} personas</span>
                    <strong className="sg-cifra">
                      <small>USD</small> {formatoTarifa(TRAMOS[i].centavos)}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
            <div className="em-calculadora">
              <ElegirPersonas valor={personas} onCambiar={setPersonas} />
              <p className="em-pago">
                Mercado Pago cobra en pesos el primer mes, en un pago único. Con ese pago se activa PhishGuard en tu
                cuenta.
              </p>
              <Link className="sg-boton sg-boton-pg em-calculadora-boton" to={destino}>
                Adquirir PhishGuard
              </Link>
              <p className="em-terminos">
                Al adquirirlo aceptás los <Link to="/terminos">términos y condiciones de servicio</Link>.
              </p>
            </div>
          </div>
        </section>

        <section className="em-seccion" aria-labelledby="em-video">
          <div className="em-ancho">
            <h2 id="em-video" className="em-titulo">
              Mirá cómo se usa
            </h2>
            <p className="em-video-texto">
              Un recorrido por el panel con una empresa y datos de ejemplo: armás una campaña, ves lo que le aparece a
              quien toca el enlace y cómo queda el tablero.
            </p>
            <VideoPhishGuard notebook />
          </div>
        </section>

        <section className="em-seccion sg-invertida" aria-labelledby="em-incluye">
          <div className="em-ancho">
            <h2 id="em-incluye" className="em-titulo">
              Qué tenés en el panel
            </h2>
            <div className="em-incluye">
              {incluye.map(([icono, titulo, texto]) => (
                <article key={titulo} className="em-item">
                  <IconoDuo icono={icono} tono="pg" />
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="em-seccion" aria-labelledby="em-preguntas">
          <div className="em-ancho em-faq">
            <div>
              <h2 id="em-preguntas" className="em-titulo">
                Preguntas frecuentes
              </h2>
            </div>
            <div className="em-preguntas">
              {preguntas.map(([pregunta, respuesta]) => (
                <details key={pregunta}>
                  <summary>{pregunta}</summary>
                  <p>{respuesta}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="sg-banda sg-banda-cian em-cierre" aria-labelledby="em-cierre-titulo">
          <Logo className="sg-banda-logo" />
          <div className="em-ancho em-cierre-centro">
            <h2 id="em-cierre-titulo">¿Tenés dudas antes de empezar?</h2>
            <p>Contanos cuántas personas son y cómo se comunican, y te ayudamos a armar la primera campaña.</p>
            <div className="em-acciones">
              <Link className="sg-boton sg-boton-blanco" to={destino}>
                Adquirir PhishGuard
              </Link>
              <Link className="sg-boton-sec sg-boton-vidrio" to="/contacto">
                Escribinos
              </Link>
            </div>
          </div>
        </section>
      </div>
    </Marco>
  )
}

export default Empresas
