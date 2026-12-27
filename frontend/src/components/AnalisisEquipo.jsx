import { useState } from 'react'
import { Link } from 'react-router'
import { ChalkboardTeacher } from '@phosphor-icons/react/dist/csr/ChalkboardTeacher'
import { Equals } from '@phosphor-icons/react/dist/csr/Equals'
import { HourglassMedium } from '@phosphor-icons/react/dist/csr/HourglassMedium'
import { Medal } from '@phosphor-icons/react/dist/csr/Medal'
import { Target } from '@phosphor-icons/react/dist/csr/Target'
import { TrendDown } from '@phosphor-icons/react/dist/csr/TrendDown'
import { TrendUp } from '@phosphor-icons/react/dist/csr/TrendUp'
import CifraQueCuenta from './CifraQueCuenta.jsx'
import IconoDuo from './IconoDuo.jsx'
import {
  deQuienesCayeron,
  despuesPersona,
  filtrarPersonas,
  FILTROS_PERSONAS,
  iniciales,
  NIVELES_CALOR,
  notaDelGrafico,
  PUNTOS_DEL_GRAFICO,
  resultadoPersona,
  vecesPersona,
} from '../lib/analisisEquipo.js'
import { rutaEnApp } from '../lib/esAppNativa.js'
import { embudoCampana, textoDiferencia } from '../lib/resumenPhishguard.js'
import { DIAS_PARA_CERRAR, notaDeQuienesNoEstan } from '../lib/tableroEquipo.js'
import './AnalisisEquipo.css'

const FECHA = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' })

const ICONO_TENDENCIA = { mejor: TrendDown, peor: TrendUp, igual: Equals }

export function Tendencia({ diferencia, reciente = false }) {
  const cambio = textoDiferencia(diferencia, reciente)
  if (!cambio) return <span className="ae-tendencia">Es la primera campaña</span>
  const Icono = reciente ? HourglassMedium : ICONO_TENDENCIA[cambio.tono]
  return (
    <span className={`ae-tendencia ae-tendencia-${cambio.tono}`}>
      <Icono weight="bold" aria-hidden="true" />
      {cambio.texto}
    </span>
  )
}

export function Embudo({ campana, titulo = 'Qué pasó con el mensaje' }) {
  const filas = embudoCampana(campana)
  if (filas.length === 0) return null
  return (
    <div className="ae-embudo">
      <h3 className="ae-embudo-titulo">{titulo}</h3>
      <ol>
        {filas.map((fila, indice) => (
          <li key={fila.id} className={`ae-embudo-fila ae-embudo-${fila.tono}`} style={{ '--orden': indice }}>
            <span className="ae-embudo-texto">
              <span>{fila.etiqueta}</span>
              <small>{fila.detalle}</small>
            </span>
            <span className="ae-embudo-barra" aria-hidden="true">
              {fila.valor > 0 ? <i style={{ '--ancho': `${fila.ancho}%` }} /> : null}
            </span>
            <strong>{fila.valor}</strong>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function Protagonista({ ultima, cifras, animar = true }) {
  if (!ultima) return null
  const cayeron = deQuienesCayeron(cifras)
  return (
    <section className="ae-prota" aria-labelledby="ae-prota-titulo">
      <div className="ae-prota-cifra">
        <h2 id="ae-prota-titulo" className="ae-prota-etiqueta">
          Última campaña · «{ultima.nombre}»
        </h2>
        <p className="ae-prota-numero">
          {animar ? <CifraQueCuenta valor={ultima.porcentaje} /> : ultima.porcentaje}
          <span> %</span>
        </p>
        <p className="ae-prota-texto">tocó el enlace</p>
        <Tendencia diferencia={ultima.diferencia} reciente={ultima.reciente} />
        <dl className="ae-chicas">
          <div>
            <dt>Recibieron alguna simulación</dt>
            <dd>
              {cifras.evaluadas} de {cifras.personas}
            </dd>
          </div>
          <div>
            <dt>Cayeron alguna vez</dt>
            <dd>{cifras.pctCayeron} %</dd>
          </div>
          <div>
            <dt>De quienes cayeron, terminó la explicación</dt>
            <dd>{cayeron.explicacion}</dd>
          </div>
          <div>
            <dt>De quienes cayeron, no volvió a caer</dt>
            <dd>{cayeron.sinRecaer}</dd>
          </div>
        </dl>
      </div>
      <Embudo campana={ultima} />
    </section>
  )
}

export function ComoLeer() {
  return (
    <details className="ae-como">
      <summary>¿Cómo se lee esto?</summary>
      <dl>
        <div>
          <dt>Cayó</dt>
          <dd>En la última simulación que recibió, tocó el enlace o cargó datos. No pasó nada malo: era una práctica.</dd>
        </div>
        <div>
          <dt>Mejoró</dt>
          <dd>Había caído antes y en la última simulación no.</dd>
        </div>
        <div>
          <dt>Último resultado</dt>
          <dd>
            Una simulación nueva cuenta a los {DIAS_PARA_CERRAR} días, o antes si la persona ya tocó el enlace o reconoció el engaño.
          </dd>
        </div>
        <div>
          <dt>Explicación</dt>
          <dd>Lo que la persona ve apenas cae: por qué era un engaño y cómo darse cuenta la próxima vez.</dd>
        </div>
        <div>
          <dt>Refuerzo</dt>
          <dd>Una segunda simulación, un poco más difícil, que reciben a las 3 semanas quienes cayeron.</dd>
        </div>
        <div>
          <dt>Área para reforzar</dt>
          <dd>El sector donde más gente cayó la última vez. Ahí conviene la próxima campaña o una charla.</dd>
        </div>
      </dl>
    </details>
  )
}

export function Evolucion({ evolucion }) {
  const puntos = evolucion.slice(-PUNTOS_DEL_GRAFICO)
  if (puntos.length < 2) {
    return (
      <section className="ae-tarjeta ae-evolucion" aria-labelledby="ae-evolucion">
        <h2 id="ae-evolucion">Cómo viene campaña a campaña</h2>
        <p className="ae-nota">Cuando tengas dos campañas o más, acá vas a ver si el equipo cae cada vez menos.</p>
      </section>
    )
  }
  const ancho = 520
  const alto = 210
  const margen = { izq: 44, der: 20, arr: 26, aba: 34 }
  const aire = 32
  const maximo = Math.max(50, Math.ceil(Math.max(...puntos.map((p) => p.porcentaje)) / 10) * 10)
  const x = (i) => margen.izq + aire + (i * (ancho - margen.izq - margen.der - 2 * aire)) / (puntos.length - 1)
  const y = (v) => margen.arr + (1 - v / maximo) * (alto - margen.arr - margen.aba)

  return (
    <section className="ae-tarjeta ae-evolucion" aria-labelledby="ae-evolucion">
      <h2 id="ae-evolucion">Cómo viene campaña a campaña</h2>
      <svg className="ae-grafico" viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-label={puntos.map((p) => `${p.nombre}: ${p.porcentaje} %`).join(', ')}>
        {[0, maximo / 2, maximo].map((v) => (
          <g key={v}>
            <line x1={margen.izq} x2={ancho - margen.der} y1={y(v)} y2={y(v)} className="ae-grafico-linea" />
            <text x={margen.izq - 8} y={y(v) + 4} textAnchor="end" className="ae-grafico-eje">
              {v} %
            </text>
          </g>
        ))}
        <polyline className="ae-grafico-trazo" points={puntos.map((p, i) => `${x(i)},${y(p.porcentaje)}`).join(' ')} />
        {puntos.map((p, i) => (
          <g key={p.id}>
            <circle cx={x(i)} cy={y(p.porcentaje)} r="5.5" className="ae-grafico-punto" />
            <text x={x(i)} y={y(p.porcentaje) - 11} textAnchor="middle" className="ae-grafico-valor">
              {p.porcentaje} %
            </text>
            <text x={x(i)} y={alto - 10} textAnchor="middle" className="ae-grafico-eje">
              {FECHA.format(new Date(p.fecha))}
            </text>
          </g>
        ))}
      </svg>
      <p className="ae-nota">{notaDelGrafico(evolucion)}</p>
    </section>
  )
}

function textoCelda(celda) {
  return `${celda.cayeron} de ${celda.recibieron === undefined ? celda.evaluadas : celda.recibieron}`
}

export function MapaCalor({ mapa }) {
  const { columnas, filas } = mapa
  const peor = filas.find((fila) => fila.reforzar)
  const conColumnas = columnas.length > 1
  return (
    <section className="ae-tarjeta ae-calor" aria-labelledby="ae-areas">
      <h2 id="ae-areas">Por área</h2>
      {filas.length === 0 ? (
        <p className="ae-nota">Todavía ningún área recibió una simulación.</p>
      ) : (
        <>
          <p className="ae-calor-ayuda">
            {conColumnas
              ? '% que tocó el enlace, campaña a campaña. La última columna junta el último resultado de cada persona.'
              : '% que tocó el enlace.'}
          </p>
          <div className="ae-calor-wrap" role="region" aria-label="Mapa por área" tabIndex={0}>
            <table className="ae-calor-tabla">
              <thead>
                <tr>
                  <th scope="col">Área</th>
                  {conColumnas
                    ? columnas.map((columna) => (
                        <th key={columna.id} scope="col" title={columna.nombre}>
                          {FECHA.format(new Date(columna.fecha))}
                          {columna.esRefuerzo ? <small>refuerzo</small> : null}
                        </th>
                      ))
                    : null}
                  <th scope="col" className="ae-calor-total">
                    {conColumnas ? 'Último resultado' : 'Tocaron el enlace'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filas.map((fila) => (
                  <tr key={fila.area}>
                    <th scope="row">
                      <span className="ae-calor-area">{fila.area}</span>
                      {fila.reforzar ? <span className="ae-etiqueta">Reforzar</span> : null}
                    </th>
                    {conColumnas
                      ? fila.celdas.map((celda, indice) => (
                          <td key={columnas[indice].id}>
                            {celda ? (
                              <span className={`ae-celda ae-calor-${celda.nivel}`} title={`${textoCelda(celda)} personas`}>
                                {celda.porcentaje} %<span className="visualmente-oculto"> ({textoCelda(celda)})</span>
                              </span>
                            ) : (
                              <span className="ae-celda ae-celda-vacia" title="No recibieron esta campaña">
                                —<span className="visualmente-oculto"> No la recibieron</span>
                              </span>
                            )}
                          </td>
                        ))
                      : null}
                    <td className="ae-calor-total">
                      <span className={`ae-celda ae-calor-${fila.total.nivel}`} title={`${textoCelda(fila.total)} personas`}>
                        {fila.total.porcentaje} %<small>{textoCelda(fila.total)}</small>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="ae-calor-leyenda" aria-label="Qué quiere decir cada color">
            {NIVELES_CALOR.map((item) => (
              <li key={item.nivel}>
                <span className={`ae-calor-muestra ae-calor-${item.nivel}`} aria-hidden="true" />
                {item.texto}
              </li>
            ))}
          </ul>
          <p className="ae-nota">
            {peor ? `${peor.area} es el área donde más gente cayó la última vez.` : 'Nadie cayó la última vez. ¡Muy bien!'}
          </p>
        </>
      )}
    </section>
  )
}

const ICONO_RECOMENDACION = { refuerzo: Target, capacitacion: ChalkboardTeacher, dificil: Medal }

function iconoDe(item) {
  if (item.id === 'evolucion') return item.tono === 'verde' ? TrendDown : TrendUp
  return ICONO_RECOMENDACION[item.id] ?? Target
}

export function Recomendaciones({ lista, accion }) {
  if (lista.length === 0) return null
  return (
    <section className="ae-recos" aria-labelledby="ae-recos">
      <h2 id="ae-recos">Qué hacer ahora</h2>
      <ul>
        {lista.map((item) => (
          <li key={item.id} className={`ae-reco ae-reco-${item.tono}`}>
            <IconoDuo icono={iconoDe(item)} tono={item.tono} />
            <div className="ae-reco-texto">
              <strong>{item.titulo}</strong>
              <p>{item.texto}</p>
            </div>
            {accion ? accion(item) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function TablaPersonas({ porPersona, fuera = 0, conFiltros = true, filtro: filtroPedido, onFiltro }) {
  const [filtroPropio, setFiltroPropio] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const filtro = filtroPedido ?? filtroPropio
  const setFiltro = onFiltro ?? setFiltroPropio
  const visibles = conFiltros ? filtrarPersonas(porPersona, filtro, busqueda) : porPersona

  return (
    <section className="ae-tarjeta" aria-labelledby="ae-personas">
      <div className="ae-cabeza">
        <h2 id="ae-personas" tabIndex={-1}>
          Por persona
        </h2>
        {conFiltros ? (
          <div className="ae-herramientas">
            <div className="ae-filtros" role="group" aria-label="Filtrar por resultado">
              {FILTROS_PERSONAS.map((opcion) => (
                <button
                  key={opcion.id}
                  type="button"
                  className={filtro === opcion.id ? 'ae-filtro ae-filtro-activo' : 'ae-filtro'}
                  aria-pressed={filtro === opcion.id}
                  onClick={() => setFiltro(opcion.id)}
                >
                  {opcion.etiqueta}
                </button>
              ))}
            </div>
            <label className="ae-buscar">
              <span className="visualmente-oculto">Buscar a alguien</span>
              <input type="search" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} placeholder="Buscar a alguien" />
            </label>
          </div>
        ) : null}
      </div>
      {visibles.length === 0 ? (
        <p className="ae-nota">No hay personas con ese filtro.</p>
      ) : (
        <div className="ae-tabla-wrap">
          <table className="ae-tabla">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col" className="ae-columna-area">
                  Área
                </th>
                <th scope="col">Último resultado</th>
                <th scope="col" className="ae-despues">
                  Después
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((persona) => {
                const resultado = resultadoPersona(persona)
                const veces = vecesPersona(persona)
                const despues = despuesPersona(persona)
                return (
                  <tr key={persona.id}>
                    <td>
                      <span className="ae-persona">
                        <span className="ae-iniciales" aria-hidden="true">
                          {iniciales(persona.nombre)}
                        </span>
                        <span>
                          {persona.nombre}
                          <small className="ae-persona-area">{persona.departamento || 'General'}</small>
                        </span>
                      </span>
                    </td>
                    <td className="ae-columna-area">{persona.departamento || 'General'}</td>
                    <td>
                      <span className={`ae-pastilla ae-pastilla-${resultado.tono}`}>{resultado.etiqueta}</span>
                      {veces ? <small className="ae-veces">{veces}</small> : null}
                      {despues !== '—' ? <small className="ae-despues-chica">{despues}</small> : null}
                    </td>
                    <td className="ae-despues">{despues}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {conFiltros && filtro === 'falta' && visibles.length > 0 ? (
        <p className="ae-nota">
          Para mandar la explicación, entrá a{' '}
          <Link className="sg-enlace" to={rutaEnApp('/panel/campanas')} state={{ vista: 'lista' }}>
            Tus campañas
          </Link>
          , abrí la última que recibió la persona y tocá «Copiar la explicación».
        </p>
      ) : null}
      {fuera > 0 ? <p className="ae-nota">{notaDeQuienesNoEstan(fuera)}</p> : null}
    </section>
  )
}
