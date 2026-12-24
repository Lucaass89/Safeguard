import { useState } from 'react'
import { Link } from 'react-router'
import { Buildings } from '@phosphor-icons/react/dist/csr/Buildings'
import { ChatsCircle } from '@phosphor-icons/react/dist/csr/ChatsCircle'
import { GraduationCap } from '@phosphor-icons/react/dist/csr/GraduationCap'
import { IdentificationCard } from '@phosphor-icons/react/dist/csr/IdentificationCard'
import { UsersThree } from '@phosphor-icons/react/dist/csr/UsersThree'
import CalculadoraPrecio from '../components/CalculadoraPrecio.jsx'
import FaroPersonaje from '../components/FaroPersonaje.jsx'
import {
  BentoAviso,
  BentoEquipo,
  BentoInforme,
  BentoMensajes,
  BentoSoporte,
  BentoTablero,
  EscenaCampana,
  MensajesEscuela,
  MiniArmar,
  MiniBandeja,
  MiniExplicacion,
  MiniRegistro,
} from '../components/DibujosEmpresas.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import Logo from '../components/Logo.jsx'
import Marco from '../components/Marco.jsx'
import SpotlightCard from '../components/SpotlightCard.jsx'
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
    id: 'aviso',
    titulo: 'Aviso en el momento',
    texto: 'Cuando alguien toca el enlace te llega un correo corto, y al celular si tenés la app.',
    Dibujo: BentoAviso,
  },
  {
    id: 'equipo',
    titulo: 'Tu equipo',
    texto: 'Sumás o sacás personas de a una o con una planilla de Excel, separadas por área.',
    Dibujo: BentoEquipo,
  },
  {
    id: 'informe',
    titulo: 'Informe',
    texto: 'Quién tocó el enlace, quién se capacitó y quién mejoró. Se guarda o se imprime.',
    Dibujo: BentoInforme,
  },
  {
    id: 'mensajes',
    titulo: 'Mensajes listos',
    texto: 'Bancos, organismos, colegios, envíos y tiendas, escritos como llegan en Argentina y con marcas ficticias.',
    Dibujo: BentoMensajes,
  },
  {
    id: 'soporte',
    titulo: 'Soporte en español',
    texto: 'Por correo, con una guía para cada paso. Desde 101 personas, también por WhatsApp.',
    Dibujo: BentoSoporte,
  },
]

const ESCUELAS = [
  {
    icono: ChatsCircle,
    titulo: 'Mensajes de colegio listos.',
    texto: 'La cuota vencida por correo y la circular de la dirección por WhatsApp.',
  },
  {
    icono: UsersThree,
    titulo: 'Separado por áreas.',
    texto: 'Cargás a cada persona con su área: dirección, preceptoría, docentes o administración.',
  },
  {
    icono: IdentificationCard,
    titulo: 'Tu institución, como educativa.',
    texto: 'Lo elegís al cargar los datos. Es el mismo plan y el mismo precio por persona.',
  },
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
                    <SpotlightCard variant="dark" className="em-paso-pantalla" aria-hidden="true">
                      <Pantalla />
                    </SpotlightCard>
                    <span className="em-paso-numero" aria-hidden="true">
                      {indice + 1}
                    </span>
                    <h3>{paso.titulo}</h3>
                    <p>{paso.texto}</p>
                  </li>
                )
              })}
            </ol>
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
            <p className="em-incluye-texto">Un pedacito de cada pantalla, con datos de ejemplo.</p>
            <div className="em-bento">
              {BENTO.map(({ id, titulo, texto, Dibujo }) => (
                <SpotlightCard as="article" variant="light" key={id} className={`em-celda em-celda-${id}`}>
                  <div className="em-celda-texto">
                    <h3>{titulo}</h3>
                    <p>{texto}</p>
                  </div>
                  <div className="em-celda-dibujo" aria-hidden="true">
                    <Dibujo />
                  </div>
                </SpotlightCard>
              ))}
            </div>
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
                PhishGuard trae mensajes pensados para eso y separa los resultados por área.
              </p>
              <ul className="em-escuelas-puntos">
                {ESCUELAS.map((punto) => (
                  <li key={punto.titulo}>
                    <IconoDuo icono={punto.icono} tono="pg" tamano="chico" />
                    <p>
                      <strong>{punto.titulo}</strong> {punto.texto}
                    </p>
                  </li>
                ))}
              </ul>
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
              <Link className="sg-enlace" to="/guia">
                Leé la guía de PhishGuard paso a paso
              </Link>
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
          <div className="em-cierre-faro" aria-hidden="true">
            <FaroPersonaje sinLuz animo="guino" brazos="saluda" />
          </div>
          <div className="em-ancho em-cierre-centro">
            <h2 id="em-cierre-titulo">Probalo {DIAS_DE_PILOTO} días con tu equipo</h2>
            <p>Es gratis para hasta {PERSONAS_DE_PILOTO} personas. Si antes tenés dudas, escribinos.</p>
            <div className="em-acciones">
              <Link className="sg-boton sg-boton-blanco" to="/piloto">
                Pedí un piloto gratis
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
