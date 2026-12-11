import { useState } from 'react'
import { Link } from 'react-router'
import ElegirPersonas from '../components/ElegirPersonas.jsx'
import { CabeceraPublica, PiePublico } from '../components/Publico.jsx'
import VideoPhishGuard from '../components/VideoPhishGuard.jsx'
import { formatoTarifa, formatoUsd, MINIMO_USD, PERSONAS_POR_DEFECTO, precioPhishguard, TRAMOS } from '../lib/precioPhishguard.js'
import { pasosCampana } from '../lib/pasosCampana.js'
import './Empresas.css'

const AREAS_EJEMPLO = [
  ['Administración', 38],
  ['Ventas', 24],
  ['Depósito', 12],
]

const INCLUYE = [
  ['Tablero', 'Qué porcentaje tocó el enlace, cómo cambia de una campaña a otra y qué áreas conviene reforzar.'],
  ['Aviso en el momento', 'Te llega un correo corto cuando alguien toca el enlace.'],
  ['Informe', 'Quién tocó el enlace, quién terminó la explicación y quién mejoró. Lo guardás o lo imprimís.'],
  ['Tu equipo', 'Sumás o sacás personas de a una o con una planilla de Excel, separadas por área.'],
  ['Mensajes listos', 'Bancos, organismos, colegios, envíos y tiendas, escritos como llegan en Argentina y con marcas ficticias.'],
  ['Ayuda en español', 'Por WhatsApp y por correo. Te contestamos nosotros.'],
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
      <p className="em-ejemplo-titulo">Campaña «Aviso del banco»</p>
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
    <div className="pub em">
      <CabeceraPublica />

      <main>
        <section className="em-hero" aria-labelledby="em-titulo">
          <div className="pub-ancho em-hero-grilla">
            <div>
              <p className="pub-rotulo">PhishGuard, para empresas y escuelas</p>
              <h1 id="em-titulo">Que tu equipo reconozca la estafa antes de que llegue la de verdad.</h1>
              <p className="pub-entrada">
                Le mandás a tu equipo un mensaje de práctica que imita una estafa real. Si alguien cae, ve en el momento
                qué tenía que mirar, y vos ves en el tablero dónde conviene reforzar. Nadie recibe un reto.
              </p>
              <div className="pub-botones">
                <Link className="pub-boton" to={destino}>
                  Adquirir PhishGuard
                </Link>
                <a className="pub-boton-sec" href="#precios">
                  Ver precios
                </a>
              </div>
              <p className="em-para">
                Pensado para PyMEs, colegios e institutos. Funciona por correo, WhatsApp o SMS y no hay que instalar nada.
              </p>
            </div>
            <Ejemplo />
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="em-pasos">
          <div className="pub-ancho">
            <h2 id="em-pasos">Cómo funciona una campaña</h2>
            <ol className="em-pasos">
              {pasosCampana.map((paso, i) => (
                <li key={paso.titulo}>
                  <span className="em-paso-numero">{i + 1}</span>
                  <h3>{paso.titulo}</h3>
                  <p>{paso.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="em-video">
          <div className="pub-ancho">
            <div className="em-video-cabeza">
              <h2 id="em-video">Mirá cómo se usa</h2>
              <p>
                Un recorrido por el panel con una empresa inventada: armás una campaña, ves lo que le aparece a quien toca
                el enlace y cómo queda el tablero. Tocá un capítulo para ir directo.
              </p>
            </div>
            <VideoPhishGuard />
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="em-incluye">
          <div className="pub-ancho pub-dos">
            <h2 id="em-incluye">Qué tenés en el panel</h2>
            <dl className="em-incluye">
              {INCLUYE.map(([titulo, texto]) => (
                <div key={titulo}>
                  <dt>{titulo}</dt>
                  <dd>{texto}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="precios" className="pub-seccion em-precios" aria-labelledby="em-precios-titulo">
          <div className="pub-ancho em-precios-grilla">
            <div>
              <h2 id="em-precios-titulo">Pagás por persona, por mes</h2>
              <p className="em-precios-texto">
                Todas las personas pagan la tarifa del tramo en el que cae tu organización, con un mínimo de{' '}
                {formatoUsd(MINIMO_USD)} por mes. El plan cubre la cantidad que elegís, con un margen del 10 %.
              </p>
              <table className="em-tramos">
                <caption className="visualmente-oculto">Precio por persona según la cantidad</caption>
                <thead>
                  <tr>
                    <th scope="col">Personas</th>
                    <th scope="col">Por persona, por mes</th>
                  </tr>
                </thead>
                <tbody>
                  {RANGOS.map((rango, i) => (
                    <tr key={rango} className={precio?.tramo === TRAMOS[i] ? 'em-tramo-activo' : undefined}>
                      <th scope="row">{rango}</th>
                      <td>USD {formatoTarifa(TRAMOS[i].centavos)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="em-calculadora">
              <ElegirPersonas valor={personas} onCambiar={setPersonas} />
              <p className="em-pago">
                Mercado Pago cobra en pesos el primer mes, en un pago único. Con ese pago se activa PhishGuard en tu
                cuenta. No se renueva solo.
              </p>
              <Link className="pub-boton" to={destino}>
                Adquirir PhishGuard
              </Link>
              <p className="em-terminos">
                Al adquirirlo aceptás los <Link to="/terminos">términos y condiciones de servicio</Link>.
              </p>
            </div>
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="em-preguntas">
          <div className="pub-ancho pub-dos">
            <h2 id="em-preguntas">Preguntas frecuentes</h2>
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

        <section className="pub-seccion em-cierre" aria-labelledby="em-cierre-titulo">
          <div className="pub-ancho pub-dos">
            <h2 id="em-cierre-titulo">¿Tenés dudas antes de empezar?</h2>
            <div>
              <p>
                Contanos cuántas personas son y cómo se comunican, y te ayudamos a armar la primera campaña.
              </p>
              <div className="pub-botones">
                <Link className="pub-boton" to="/contacto">
                  Escribinos
                </Link>
                <Link className="pub-boton-sec" to={destino}>
                  Adquirir PhishGuard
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

export default Empresas
