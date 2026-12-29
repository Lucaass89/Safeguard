import { useState } from 'react'
import { Link } from 'react-router'
import { Buildings } from '@phosphor-icons/react/dist/csr/Buildings'
import { GraduationCap } from '@phosphor-icons/react/dist/csr/GraduationCap'
import { PlayCircle } from '@phosphor-icons/react/dist/csr/PlayCircle'
import CalculadoraPrecio from '../components/CalculadoraPrecio.jsx'
import Desplegable from '../components/Desplegable.jsx'
import {
  BentoInforme,
  BentoTablero,
  EscenaCampana,
  MensajesEscuela,
  MiniArmar,
  MiniBandeja,
  MiniExplicacion,
  MiniRegistro,
} from '../components/DibujosEmpresas.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import Marco from '../components/Marco.jsx'
import VideoPhishGuard from '../components/VideoPhishGuard.jsx'
import { pasosCampana } from '../lib/pasosCampana.js'
import { DIAS_DE_PILOTO, PERSONAS_DE_PILOTO } from '../lib/pedidoPiloto.js'
import { formatoUsd, MINIMO_USD, PERSONAS_POR_DEFECTO, precioPhishguard } from '../lib/precioPhishguard.js'
import './Empresas.css'

const PARA_QUIEN = ['PyMEs', 'Colegios e institutos', 'Correo, WhatsApp y SMS', 'Sin instalar nada']

const PANTALLAS_PASOS = [MiniArmar, MiniBandeja, MiniRegistro, MiniExplicacion]

const BENTO = [
  {
    id: 'tablero',
    titulo: 'Tablero',
    texto: 'Qué porcentaje tocó el enlace, cómo cambia de una campaña a otra y qué áreas reforzar.',
    Dibujo: BentoTablero,
  },
  {
    id: 'informe',
    titulo: 'Informe',
    texto: 'Quién tocó el enlace, quién se capacitó y quién mejoró. Se guarda o se imprime.',
    Dibujo: BentoInforme,
  },
]

const TAMBIEN = [
  ['Aviso en el momento', 'Cuando alguien toca el enlace te llega un correo corto, y al celular si tenés la app.'],
  ['Tu equipo por planilla', 'Lo cargás de una vez desde Excel o CSV, separado por área, o de a una persona.'],
  ['Mensajes listos', 'Bancos, organismos, colegios, envíos y tiendas, escritos como llegan en Argentina y con marcas ficticias.'],
  ['Soporte en español', 'Por correo, con una guía para cada paso. Desde 101 personas, también por WhatsApp.'],
]

const preguntas = [
  [
    '¿Se sanciona a quien cae?',
    'No. Es un ejercicio de capacitación: la persona ve en el momento por qué era riesgoso y a las 3 semanas recibe un refuerzo. Los resultados no se usan para sancionar.',
  ],
  [
    '¿Y si el antivirus del correo abre el enlace solo?',
    'No cuenta como clic. Esperamos una señal de que hay una persona: que mueva el mouse, toque la pantalla o escriba. Las aperturas sin esas señales las ves aparte en la campaña. No es infalible: si un resultado te llama la atención, hablá con la persona antes de sacar conclusiones.',
  ],
  [
    '¿Hay que instalar algo en las computadoras?',
    'No. Todo funciona en la web. Quien administra entra con su cuenta de SafeGuard.',
  ],
  [
    '¿Cómo empiezo?',
    `Con un piloto gratis de ${DIAS_DE_PILOTO} días para hasta ${PERSONAS_DE_PILOTO} personas. Lo pedís desde esta página, te respondemos por correo en 2 días hábiles, firmamos el convenio y habilitamos tu cuenta.`,
  ],
  [
    '¿Qué pasa cuando termina el piloto o el mes?',
    'Las campañas quedan en pausa hasta que pagues otro mes. Seguís viendo el tablero, los informes y tu equipo: nada se borra ese día y nada se cobra solo. Se paga con Mercado Pago, en pesos, sin suscripción ni pago anual.',
  ],
  [
    '¿Cómo es el soporte?',
    'Por correo, con respuesta en 2 días hábiles y una guía escrita para cada paso: cargar el equipo, armar la campaña y leer el tablero. Si tu plan cubre más de 100 personas, también por WhatsApp, y armamos juntos la primera campaña.',
  ],
  [
    '¿Qué pasa si se suma alguien al equipo?',
    'El plan tiene un margen del 10 % sobre las personas que elegiste, para sumar a alguien de último momento sin cambiar nada.',
  ],
]

function Empresas() {
  const [personas, setPersonas] = useState(String(PERSONAS_POR_DEFECTO))
  const [video, setVideo] = useState(false)
  const precio = precioPhishguard(personas)
  const destino = `/piloto?personas=${precio ? precio.personas : PERSONAS_POR_DEFECTO}`

  return (
    <Marco interior>
      <div className="em">
        <section className="em-hero" aria-labelledby="em-titulo">
          <div className="em-hero-brillo" aria-hidden="true" />
          <div className="em-ancho em-hero-cuerpo">
            <div className="em-hero-texto">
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
                <Link className="sg-boton sg-boton-pg" to="/piloto">
                  Pedí un piloto gratis
                </Link>
                <a className="sg-boton-sec" href="#precios">
                  Ver precios
                </a>
              </div>
              <p className="em-acciones-nota">
                {DIAS_DE_PILOTO} días para hasta {PERSONAS_DE_PILOTO} personas, sin pagar nada.
              </p>
              <ul className="em-chips" aria-label="Para quién es">
                {PARA_QUIEN.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <EscenaCampana />
          </div>
        </section>

        <section className="em-seccion em-seccion-alterna" aria-labelledby="em-pasos">
          <div className="em-ancho">
            <h2 id="em-pasos" className="em-titulo">
              Una campaña, cuatro pasos
            </h2>
            <ol className="em-recorrido">
              {pasosCampana.map((paso, indice) => {
                const Pantalla = PANTALLAS_PASOS[indice]
                return (
                  <li key={paso.titulo} className="em-paso">
                    <div className="em-paso-pantalla" aria-hidden="true">
                      <Pantalla />
                    </div>
                    <span className="em-paso-numero" aria-hidden="true">
                      {indice + 1}
                    </span>
                    <h3>{paso.titulo}</h3>
                    <p>{paso.texto}</p>
                  </li>
                )
              })}
            </ol>
            <Desplegable
              icono={<IconoDuo icono={PlayCircle} tono="pg" />}
              titulo="Mirá cómo se usa el panel"
              texto="Un video con una empresa y datos de ejemplo: armás la campaña, ves lo que le aparece a quien toca el enlace y cómo queda el tablero."
              abierto={video}
              onCambiar={setVideo}
            >
              <VideoPhishGuard notebook />
            </Desplegable>
          </div>
        </section>

        <section className="em-seccion sg-invertida" aria-labelledby="em-incluye">
          <div className="em-ancho">
            <h2 id="em-incluye" className="em-titulo">
              Qué tenés en el panel
            </h2>
            <div className="em-bento">
              {BENTO.map(({ id, titulo, texto, Dibujo }) => (
                <article key={id} className={`em-celda em-celda-${id}`}>
                  <div className="em-celda-texto">
                    <h3>{titulo}</h3>
                    <p>{texto}</p>
                  </div>
                  <div className="em-celda-dibujo" aria-hidden="true">
                    <Dibujo />
                  </div>
                </article>
              ))}
            </div>
            <ul className="em-tambien">
              {TAMBIEN.map(([titulo, texto]) => (
                <li key={titulo}>
                  <strong>{titulo}</strong>
                  <span>{texto}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="em-seccion em-escuelas" aria-labelledby="em-escuelas-titulo">
          <div className="em-ancho em-escuelas-cuerpo">
            <div className="em-escuelas-texto">
              <p className="em-eti sg-chip sg-chip-pg">
                <GraduationCap weight="duotone" aria-hidden="true" />
                Colegios e institutos
              </p>
              <h2 id="em-escuelas-titulo" className="em-titulo">
                En la escuela, la trampa llega como cuota o como circular.
              </h2>
              <p className="em-escuelas-bajada">
                Administración, preceptoría y docentes reciben todos los días pedidos de pago y autorizaciones.
                PhishGuard trae mensajes pensados para eso y separa los resultados por área, con el mismo precio por persona.
              </p>
              <div className="em-acciones">
                <Link className="sg-boton sg-boton-pg" to="/piloto">
                  Pedí un piloto para tu institución
                </Link>
              </div>
            </div>
            <MensajesEscuela />
          </div>
        </section>

        <section id="precios" className="em-seccion em-seccion-alterna" aria-labelledby="em-precios-titulo">
          <div className="em-ancho">
            <div className="em-precios-cabeza">
              <h2 id="em-precios-titulo" className="em-titulo">
                Pagás por persona, por mes
              </h2>
              <p>
                Después del piloto. Mové el deslizador o escribí la cantidad: cuantas más personas, menos paga cada una,
                con un mínimo de {formatoUsd(MINIMO_USD)} por mes.
              </p>
            </div>
            <CalculadoraPrecio valor={personas} onCambiar={setPersonas}>
              <Link className="sg-boton sg-boton-pg em-calculadora-boton" to={destino}>
                Pedí un piloto gratis
              </Link>
              <p className="em-terminos">
                ¿Ya tenés un piloto o un plan? <Link to="/adquirir">Pagá un mes</Link>
              </p>
            </CalculadoraPrecio>
          </div>
        </section>

        <section className="em-seccion" aria-labelledby="em-preguntas">
          <div className="em-ancho em-faq">
            <div>
              <h2 id="em-preguntas" className="em-titulo">
                Preguntas frecuentes
              </h2>
              <p className="em-faq-texto">
                Todo el recorrido está en la <Link to="/guia">guía de PhishGuard, paso a paso</Link>. Si te queda una duda,
                escribinos.
              </p>
              <div className="em-acciones">
                <Link className="sg-boton sg-boton-pg" to="/piloto">
                  Pedí un piloto gratis
                </Link>
                <Link className="sg-boton-sec" to="/contacto">
                  Escribinos
                </Link>
              </div>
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
      </div>
    </Marco>
  )
}

export default Empresas
