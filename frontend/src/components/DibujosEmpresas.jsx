import { Check } from '@phosphor-icons/react/dist/csr/Check'
import { Cursor } from '@phosphor-icons/react/dist/csr/Cursor'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { FileXls } from '@phosphor-icons/react/dist/csr/FileXls'
import { Lightbulb } from '@phosphor-icons/react/dist/csr/Lightbulb'
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple'
import { Printer } from '@phosphor-icons/react/dist/csr/Printer'
import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck'
import { User } from '@phosphor-icons/react/dist/csr/User'
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo'
import { PASOS_CAMPANA } from '../lib/armarCampana.js'
import {
  areasDeEjemplo,
  avisoDeCaida,
  correoDeEjemplo,
  filasDeEjemplo,
  pistasDeEjemplo,
  PLANTILLA_EJEMPLO,
  PLANTILLAS_ESCUELA,
  plantillasDeEjemplo,
  recomendacionesDeEjemplo,
  resumenDeEjemplo,
  TITULO_LECCION,
} from '../lib/ejemploPhishguard.js'
import Logo from './Logo.jsx'
import './DibujosEmpresas.css'

function Anillo({ porcentaje, tamano = 96, grosor = 9 }) {
  const radio = 40 - grosor / 2 - 1
  const vuelta = 2 * Math.PI * radio
  return (
    <svg className="de-anillo" viewBox="0 0 80 80" width={tamano} height={tamano}>
      <circle cx="40" cy="40" r={radio} className="de-anillo-fondo" strokeWidth={grosor} />
      <circle
        cx="40"
        cy="40"
        r={radio}
        className="de-anillo-valor"
        strokeWidth={grosor}
        strokeDasharray={`${(vuelta * porcentaje) / 100} ${vuelta}`}
        transform="rotate(-90 40 40)"
      />
    </svg>
  )
}

function Puntos() {
  return (
    <span className="de-puntos">
      <i />
      <i />
      <i />
    </span>
  )
}

function Tramos({ tramos }) {
  return tramos.map((tramo, indice) =>
    tramo.pista ? (
      <mark key={indice} className={`de-marca de-marca-${tramo.pista}`} data-numero={tramo.numero}>
        {tramo.pista === 'enlace' ? (
          <>
            <LinkSimple weight="bold" />
            enlace
          </>
        ) : (
          tramo.texto
        )}
      </mark>
    ) : (
      <span key={indice}>{tramo.texto}</span>
    ),
  )
}

function Areas({ conReforzar = false }) {
  return (
    <ul className="de-areas">
      {areasDeEjemplo().map(({ area, porcentaje, reforzar }) => (
        <li key={area}>
          <span className="de-areas-nombre">
            {area}
            {conReforzar && reforzar && <span className="de-reforzar">Reforzar</span>}
          </span>
          <i>
            <b style={{ width: `${porcentaje}%` }} />
          </i>
          <span className="de-areas-valor">{porcentaje} %</span>
        </li>
      ))}
    </ul>
  )
}

function CorreoTrampa({ conCursor = true }) {
  const correo = correoDeEjemplo()
  return (
    <div className="de-correo">
      <div className="de-correo-barra">
        <Puntos />
        <span>Bandeja de entrada</span>
      </div>
      <div className="de-correo-cuerpo">
        <div className="de-correo-de">
          <span className="de-avatar">{correo.nombre.charAt(0)}</span>
          <span className="de-correo-quien">
            <strong>{correo.nombre}</strong>
            <small>{correo.direccion}</small>
          </span>
          <time>10:41</time>
        </div>
        <p className="de-correo-asunto">{correo.asunto}</p>
        {correo.bloques.map((bloque, indice) =>
          bloque.boton ? (
            <span key={indice} className="de-correo-boton">
              {bloque.boton}
              {conCursor && (
                <>
                  <span className="de-num de-num-boton">2</span>
                  <span className="de-clic" />
                  <Cursor weight="fill" className="de-cursor" />
                </>
              )}
            </span>
          ) : (
            <p key={indice} className="de-correo-texto">
              {bloque.texto}
            </p>
          ),
        )}
      </div>
    </div>
  )
}

function ContenidoTablero() {
  const resumen = resumenDeEjemplo()
  return (
    <>
      <p className="de-firma">
        <Logo className="de-logo" />
        PhishGuard · Tablero
      </p>
      <p className="de-tablero-titulo">Campaña «{resumen.campana}»</p>
      <div className="de-tablero-anillo">
        <Anillo porcentaje={resumen.porcentaje} tamano={80} />
        <div>
          <strong>{resumen.porcentaje} %</strong>
          <span>tocó el enlace</span>
          <span className="de-mejora">{resumen.comparacion}</span>
        </div>
      </div>
      <Areas />
    </>
  )
}

export function TarjetaTablero({ className = '' }) {
  return (
    <div className={['de', 'de-tarjeta-tablero', className].filter(Boolean).join(' ')} aria-hidden="true">
      <ContenidoTablero />
    </div>
  )
}

export function CorreoYTablero({ className = '' }) {
  return (
    <div className={['de', 'de-pila', className].filter(Boolean).join(' ')} aria-hidden="true">
      <div className="de-pila-correo">
        <CorreoTrampa conCursor={false} />
      </div>
      <div className="de-tarjeta-tablero de-pila-tablero">
        <ContenidoTablero />
      </div>
    </div>
  )
}

export function EscenaCampana() {
  return (
    <figure className="de de-escena">
      <div className="de-escena-capas" aria-hidden="true">
        <div className="de-tablero">
          <span className="de-num">4</span>
          <ContenidoTablero />
        </div>
        <div className="de-escena-correo">
          <span className="de-num">1</span>
          <CorreoTrampa />
        </div>
        <div className="de-leccion">
          <span className="de-num">3</span>
          <p className="de-firma">
            <Logo className="de-logo" />
            Entrenamiento de PhishGuard
          </p>
          <p className="de-leccion-titulo">
            <ShieldCheck weight="duotone" />
            {TITULO_LECCION}
          </p>
          <p className="de-leccion-pista">
            <Lightbulb weight="duotone" />
            {PLANTILLA_EJEMPLO.leccion}
          </p>
          <span className="de-boton">Entendido</span>
        </div>
      </div>
      <figcaption className="de-escena-pie">
        <ol className="de-historia">
          <li>Le llega el mensaje</li>
          <li>Toca el enlace</li>
          <li>Ve en el momento por qué era trampa</li>
          <li>Vos lo ves en el tablero</li>
        </ol>
        <p className="de-ficticio">Ejemplo con datos ficticios</p>
      </figcaption>
    </figure>
  )
}

export function MiniArmar() {
  const plantillas = plantillasDeEjemplo([PLANTILLA_EJEMPLO, PLANTILLAS_ESCUELA.cuota])
  return (
    <div className="de de-mini de-mini-armar">
      <ol className="de-guia">
        {PASOS_CAMPANA.map((paso, indice) => (
          <li key={paso.id} className={indice === 0 ? 'de-guia-hecho' : indice === 1 ? 'de-guia-actual' : undefined}>
            {indice === 0 ? <Check weight="bold" /> : indice + 1}
          </li>
        ))}
      </ol>
      <p className="de-mini-rotulo">{PASOS_CAMPANA[1].titulo}</p>
      <div className="de-plantillas">
        {plantillas.map((plantilla, indice) => (
          <div key={plantilla.titulo} className={indice === 0 ? 'de-plantilla de-plantilla-elegida' : 'de-plantilla'}>
            {indice === 0 && <Check weight="bold" className="de-plantilla-check" />}
            <strong>{plantilla.marca}</strong>
            <span>{plantilla.detalle}</span>
            <span className="de-plantilla-nivel">{plantilla.dificultad}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function MiniBandeja() {
  const correo = correoDeEjemplo()
  return (
    <div className="de de-mini de-mini-bandeja">
      <p className="de-mini-cabeza">
        <EnvelopeSimple weight="duotone" />
        Bandeja de entrada
      </p>
      <ul className="de-bandeja">
        <li className="de-bandeja-nuevo">
          <span className="de-bandeja-quien">
            {correo.nombre}
            <time>10:41</time>
          </span>
          <span className="de-bandeja-asunto">{correo.asunto}</span>
          <Cursor weight="fill" className="de-cursor de-cursor-bandeja" />
        </li>
        <li>
          <span className="de-bandeja-quien">
            Proveedores
            <time>9:12</time>
          </span>
          <span className="de-bandeja-asunto">Factura de noviembre</span>
        </li>
        <li>
          <span className="de-bandeja-quien">
            Recursos humanos
            <time>Ayer</time>
          </span>
          <span className="de-bandeja-asunto">Recibo de sueldo</span>
        </li>
      </ul>
    </div>
  )
}

function Resultado({ resultado }) {
  return <span className={`de-chip de-chip-${resultado.tono}`}>{resultado.etiqueta}</span>
}

export function MiniRegistro() {
  const filas = filasDeEjemplo().slice(0, 3)
  return (
    <div className="de de-mini de-mini-registro">
      <p className="de-mini-cabeza">
        <Logo className="de-logo" />
        Campaña «{resumenDeEjemplo().campana}»
      </p>
      <ul className="de-registro">
        {filas.map((fila) => (
          <li key={fila.nombre}>
            <span className="de-iniciales">{fila.iniciales}</span>
            <span className="de-registro-quien">
              <strong>{fila.nombre}</strong>
              <small>{fila.hora ? `${fila.evento} · ${fila.hora}` : fila.evento}</small>
            </span>
            <Resultado resultado={fila.resultado} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MiniExplicacion() {
  const marcas = pistasDeEjemplo()
  return (
    <div className="de de-mini de-mini-explicacion">
      <p className="de-mini-titulo">
        <ShieldCheck weight="duotone" />
        {TITULO_LECCION}
      </p>
      <div className="de-mini-mensaje">
        <p>
          De:{' '}
          <mark className="de-marca de-marca-remitente" data-numero={marcas.remitente.numero}>
            {marcas.remitente.nombre}
          </mark>
        </p>
        <p>
          <Tramos tramos={marcas.asunto} />
        </p>
      </div>
      <span className="de-boton">Entendido</span>
    </div>
  )
}

export function BentoTablero() {
  const resumen = resumenDeEjemplo()
  return (
    <div className="de de-bento-tablero">
      <p className="de-panel-cabeza">
        <Logo className="de-logo" />
        PhishGuard · Tablero
        <span>Última campaña</span>
      </p>
      <div className="de-tablero-anillo de-tablero-anillo-grande">
        <Anillo porcentaje={resumen.porcentaje} tamano={128} grosor={10} />
        <div>
          <strong>{resumen.porcentaje} %</strong>
          <span>tocó el enlace en «{resumen.campana}»</span>
          <span className="de-mejora">{resumen.comparacion}</span>
        </div>
      </div>
      <div className="de-bento-evolucion">
        <p className="de-panel-rotulo">Campaña por campaña</p>
        <div className="de-evolucion">
          {resumen.barras.map((barra, indice) => (
            <div key={barra.nombre} className={indice === resumen.barras.length - 1 ? 'de-evolucion-ultima' : undefined}>
              <span className="de-evolucion-valor">{barra.porcentaje} %</span>
              <i style={{ height: `${barra.alto}%` }} />
              <span className="de-evolucion-nombre">{barra.nombre}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="de-bento-areas">
        <p className="de-panel-rotulo">Por área</p>
        <Areas conReforzar />
      </div>
    </div>
  )
}

export function BentoAviso() {
  const aviso = avisoDeCaida({ nombre: 'Ana López', area: 'Administración' })
  return (
    <div className="de de-aviso">
      <p className="de-aviso-cabeza">
        <span className="de-aviso-icono">
          <EnvelopeSimple weight="fill" />
        </span>
        PhishGuard
        <time>ahora</time>
      </p>
      <p className="de-aviso-asunto">{aviso.asunto}</p>
      <p className="de-aviso-texto">{aviso.texto}</p>
      <p className="de-aviso-texto de-aviso-cierre">{aviso.cierre}</p>
    </div>
  )
}

export function BentoEquipo() {
  const filas = filasDeEjemplo()
  return (
    <div className="de de-equipo">
      <ul>
        {filas.slice(0, 3).map((fila) => (
          <li key={fila.nombre}>
            <span className="de-iniciales">{fila.iniciales}</span>
            <span className="de-equipo-nombre">{fila.nombre}</span>
            <span className="de-area">{fila.area}</span>
          </li>
        ))}
      </ul>
      <p className="de-archivo">
        <FileXls weight="duotone" />
        equipo.xlsx
        <span>Importar desde Excel o CSV</span>
      </p>
    </div>
  )
}

export function BentoInforme() {
  const filas = filasDeEjemplo()
  const recos = recomendacionesDeEjemplo()
  return (
    <div className="de de-informe">
      <p className="de-informe-cabeza">
        <span>
          <strong>Informe</strong> · Campaña «{resumenDeEjemplo().campana}»
        </span>
        <span className="de-informe-pdf">
          <Printer weight="duotone" />
          Guardar en PDF
        </span>
      </p>
      <div className="de-recos">
        <p className="de-panel-rotulo">Qué hacer ahora</p>
        <ol>
          {recos.map((reco) => (
            <li key={reco.id}>{reco.titulo}</li>
          ))}
        </ol>
      </div>
      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Área</th>
            <th>Resultado</th>
            <th>Después</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={fila.nombre}>
              <td>
                <span className="de-persona">
                  <span className="de-iniciales">{fila.iniciales}</span>
                  {fila.nombre}
                </span>
              </td>
              <td>{fila.area}</td>
              <td>
                <Resultado resultado={fila.resultado} />
              </td>
              <td className="de-informe-despues">{fila.despues}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function BentoMensajes() {
  return (
    <ul className="de de-mensajes">
      {plantillasDeEjemplo().map((plantilla) => (
        <li key={plantilla.titulo}>
          <strong>{plantilla.marca}</strong>
          <span>{plantilla.detalle}</span>
          <span className="de-mensajes-canal">
            {plantilla.canal} · {plantilla.dificultad}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function BentoSoporte() {
  return (
    <div className="de de-soporte">
      <p className="de-soporte-yo">¿Cómo sumo a alguien que entró esta semana?</p>
      <p className="de-soporte-equipo">
        <WhatsappLogo weight="fill" />
        Desde Tu empresa, con «Sumar personas». Te paso los pasos por acá.
      </p>
    </div>
  )
}

export function MensajesEscuela() {
  const { cuota, circular } = PLANTILLAS_ESCUELA
  const correo = correoDeEjemplo(cuota)
  const [antes] = circular.cuerpo.split('{link}')
  return (
    <figure className="de de-escuela">
      <div className="de-escuela-mensajes" aria-hidden="true">
        <div className="de-escuela-wa">
          <p className="de-escuela-wa-barra">
            <span className="de-avatar de-avatar-wa">
              <User weight="fill" />
            </span>
            <span>
              <strong>{circular.remitente}</strong>
              <small>Número desconocido</small>
            </span>
          </p>
          <div className="de-escuela-wa-fondo">
            <p className="de-escuela-burbuja">
              {antes}
              <span className="de-enlace">
                <LinkSimple weight="bold" />
                enlace
              </span>
              <time>8:03</time>
            </p>
          </div>
        </div>
        <div className="de-escuela-correo">
          <div className="de-correo-de">
            <span className="de-avatar">{correo.nombre.charAt(0)}</span>
            <span className="de-correo-quien">
              <strong>{correo.nombre}</strong>
              <small>{correo.direccion}</small>
            </span>
          </div>
          <p className="de-correo-asunto">{correo.asunto}</p>
          {correo.bloques.slice(1, 3).map((bloque, indice) =>
            bloque.boton ? (
              <span key={indice} className="de-correo-boton">
                {bloque.boton}
              </span>
            ) : (
              <p key={indice} className="de-correo-texto">
                {bloque.texto}
              </p>
            ),
          )}
        </div>
      </div>
      <figcaption className="de-escuela-pie">
        <span>Lo que aprende quien cae:</span>
        <ul>
          <li>{circular.leccion}.</li>
          <li>{cuota.leccion}.</li>
        </ul>
      </figcaption>
    </figure>
  )
}
