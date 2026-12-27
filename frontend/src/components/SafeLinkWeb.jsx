import { Camera } from '@phosphor-icons/react/dist/csr/Camera'
import { ChatCircleText } from '@phosphor-icons/react/dist/csr/ChatCircleText'
import { ClockCounterClockwise } from '@phosphor-icons/react/dist/csr/ClockCounterClockwise'
import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck'
import { useEffect, useEffectEvent, useState } from 'react'
import { Link, useNavigationType } from 'react-router'
import AvisoALaVista from './AvisoALaVista.jsx'
import CajaRevisar from './CajaRevisar.jsx'
import ChipEstado from './ChipEstado.jsx'
import FaroPersonaje from './FaroPersonaje.jsx'
import IconoDuo from './IconoDuo.jsx'
import MisReportes from './MisReportes.jsx'
import { agruparActividad, detalleDe } from '../lib/agruparActividad.js'
import { EJEMPLOS_PARA_PROBAR, textoDeEjemplo } from '../lib/carruselEstafas.js'
import { buscarEnRevisados, conteoDeTotales, conteoPorNivel, FILTROS_HISTORIAL, horaDe, motivoCorto, partesDeTotales, tramosDelAnillo } from '../lib/revisados.js'
import { crearLugar, irAlLugar } from '../lib/irAlLugar.js'
import { casoDeRevisado } from '../lib/revisarSafeLink.js'
import { ingresoDesde, RUTA_REVISAR, tomarParaRevisar } from '../lib/revisionPendiente.js'
import { agruparPorDia, enlaceTraido, filtrarPorNivel, NOMBRE_TIPO, tipoDeEntrada, titularActividad } from '../lib/safelinkApp.js'
import { borrarAnalisis, useAnalisisPropios, useTotalesPropios } from '../lib/useAnalisisPropios.js'
import { useRevision } from '../lib/useRevision.js'
import { useSesion } from '../lib/useSesion.js'
import { PantallaResultado, Pasos } from '../pages/SafeLink.jsx'
import './SafeLinkWeb.css'

const TRAZOS = {
  buscar: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z', 'm15.5 15.5 4 4'],
  otra: ['M19 12a7 7 0 1 1-2.05-4.95', 'M19 4.5V9h-4.5'],
  borrar: ['M5 7h14', 'M9.5 7V5h5v2', 'M7 7l1 12.5h8L17 7'],
}

function Icono({ nombre }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TRAZOS[nombre].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

function irAlResultado() {
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.querySelector('.slw-resultado')?.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' })
}

function useRevisionWeb(alGuardar) {
  const revision = useRevision({ alGuardar })
  const [listos, setListos] = useState(0)

  useEffect(() => {
    if (listos > 0) irAlResultado()
  }, [listos])

  async function ejecutar(...pedido) {
    if (await revision.ejecutar(...pedido)) setListos((cuantos) => cuantos + 1)
  }

  function abrir(caso) {
    revision.mostrar(caso)
    setListos((cuantos) => cuantos + 1)
  }

  function revisar({ texto, archivo }) {
    if (archivo) return ejecutar('archivo', '', archivo)
    return ejecutar(tipoDeEntrada(texto), texto)
  }

  return { ...revision, ejecutar, revisar, abrir }
}

function pistaDe(texto) {
  const tipo = tipoDeEntrada(texto)
  return tipo ? `Parece ${NOMBRE_TIPO[tipo]} · Enter para revisar` : 'Enter para revisar · Shift + Enter, otra línea · soltá un archivo'
}

function volverALaCaja() {
  window.requestAnimationFrame(() => {
    window.scrollTo(0, 0)
    document.getElementById('slw-entrada')?.focus({ preventScroll: true })
  })
}

function Actividad({ totales }) {
  const partes = partesDeTotales(totales)
  const tramos = tramosDelAnillo(partes)
  return (
    <section className="slw-actividad" aria-labelledby="slw-actividad-titulo">
      <h2 id="slw-actividad-titulo">Tu actividad</h2>
      {totales.cargando ? (
        <p className="slw-nota">Contando tus revisiones…</p>
      ) : totales.error ? (
        <p className="slw-nota">
          No pudimos contar tus revisiones.{' '}
          <button type="button" className="sg-enlace" onClick={totales.recargar}>
            Probar de nuevo
          </button>
        </p>
      ) : partes.length === 0 ? (
        <p className="slw-nota">Acá vas a ver cuántas cosas revisaste y de qué color dieron.</p>
      ) : (
        <>
          <div className="slw-anillo">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle className="slw-anillo-pista" cx="60" cy="60" r="50" pathLength="100" />
              {tramos.map((tramo) => (
                <circle
                  key={tramo.id}
                  className={`slw-anillo-tramo slw-nivel-${tramo.id}`}
                  cx="60"
                  cy="60"
                  r="50"
                  pathLength="100"
                  strokeDasharray={`${tramo.largo} ${100 - tramo.largo}`}
                  strokeDashoffset={-tramo.desde}
                />
              ))}
            </svg>
            <p className="slw-anillo-centro">
              <strong className="sg-cifra-grande">{totales.total}</strong>
              <span>{totales.total === 1 ? 'revisión' : 'revisiones'}</span>
            </p>
          </div>
          <p className="slw-titular">{titularActividad(totales)}</p>
          <ul className="slw-leyenda">
            {partes.map((parte) => (
              <li key={parte.id} className={`slw-nivel-${parte.id}`}>
                <span className="slw-leyenda-punto" aria-hidden="true" />
                <span>{parte.etiqueta}</span>
                <strong className="sg-cifra">{parte.cantidad}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

const FECHA_CORTA = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' })

function NoSeLeyeron({ onReintentar }) {
  return (
    <p className="slw-nota" role="status">
      No pudimos leer tus revisiones.{' '}
      <button type="button" className="sg-enlace" onClick={onReintentar}>
        Probar de nuevo
      </button>
    </p>
  )
}

function Ultimos({ items, cargando, error, onReintentar, onAbrir }) {
  return (
    <section className="slw-ultimos" aria-labelledby="slw-ultimos-titulo">
      <div className="slw-cabeza">
        <h2 id="slw-ultimos-titulo">Lo último que revisaste</h2>
        {items.length > 0 ? (
          <Link className="sg-enlace" to="/panel/historial">
            Ver todo el historial →
          </Link>
        ) : null}
      </div>
      {cargando ? (
        <p className="slw-nota">Buscando tus revisiones…</p>
      ) : error && items.length === 0 ? (
        <NoSeLeyeron onReintentar={onReintentar} />
      ) : items.length === 0 ? (
        <div className="slw-vacio">
          <FaroPersonaje className="slw-vacio-faro" brazos="saluda" />
          <div>
            <p className="slw-vacio-titulo">Todavía no revisaste nada.</p>
            <p className="slw-nota">Pegá arriba lo que te llegó. Cuando revises algo, aparece acá y te lo guardo.</p>
          </div>
        </div>
      ) : (
        <div className="slw-tabla-lista">
          <div className="slw-fila slw-fila-cabeza" aria-hidden="true">
            <span>Resultado</span>
            <span>Qué revisaste</span>
            <span>Tipo</span>
            <span className="slw-lista-cuando">Cuándo</span>
          </div>
          <ul className="slw-lista">
            {items.map((item) => (
              <li key={item.id}>
                <button type="button" className="slw-fila" onClick={() => onAbrir(item)}>
                  <span>
                    <ChipEstado nivel={item.nivel} />
                  </span>
                  <span className={item.host ? 'slw-lista-que slw-lista-que-url' : 'slw-lista-que'}>
                    <strong>{item.titulo}</strong>
                    {item.ruta ? <span>{item.ruta}</span> : null}
                  </span>
                  <span className="slw-lista-tipo">
                    <IconoEntrada entrada={item.entrada} />
                    {item.tipo}
                  </span>
                  <span className="slw-lista-cuando sg-cifra">{FECHA_CORTA.format(new Date(item.fecha))}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

const CON_CUENTA = [
  { icono: ClockCounterClockwise, titulo: 'Tu historial', texto: 'Lo que revisás queda guardado y lo ves también en la app.' },
  { icono: Camera, titulo: 'La foto del sitio', texto: 'Ves cómo es la página sin tener que entrar.' },
  { icono: ChatCircleText, titulo: 'Faro contesta tus preguntas', texto: 'Le escribís la duda que tengas sobre cada caso.' },
]

function CrearCuenta({ className }) {
  return (
    <Link className={className} to={ingresoDesde({ pathname: RUTA_REVISAR }, { crear: true })}>
      Crear cuenta gratis
    </Link>
  )
}

function SinCuenta({ onProbar }) {
  return (
    <div className="slw-cuerpo">
      <section aria-labelledby="slw-probar-titulo">
        <h2 id="slw-probar-titulo">¿No tenés nada a mano? Probá con uno de estos</h2>
        <p className="slw-nota">Tocá uno y mirá qué color da y por qué.</p>
        <ul className="slw-probar">
          {EJEMPLOS_PARA_PROBAR.map((ejemplo) => (
            <li key={ejemplo.id}>
              <button type="button" onClick={() => onProbar(textoDeEjemplo(ejemplo))}>
                <span className="slw-probar-canal">
                  <IconoEntrada entrada={ENTRADA_DE_EJEMPLO[ejemplo.tipo]} />
                  {ejemplo.canal}
                </span>
                <span className="slw-probar-mensaje">{ejemplo.mensaje}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="slw-con-cuenta" aria-labelledby="slw-cuenta-titulo">
        <h2 id="slw-cuenta-titulo">Con una cuenta, además</h2>
        <ul>
          {CON_CUENTA.map(({ icono, titulo, texto }) => (
            <li key={titulo}>
              <IconoDuo icono={icono} tamano="chico" />
              <span>
                <strong>{titulo}</strong>
                {texto}
              </span>
            </li>
          ))}
        </ul>
        <CrearCuenta className="sg-boton" />
        <p className="slw-nota">Sin cuenta, lo que revisás no se guarda.</p>
      </section>
    </div>
  )
}

export function InicioSafeLinkWeb({ pie = null }) {
  const { sesion, cargando: cargandoSesion } = useSesion()
  const sinCuenta = !sesion && !cargandoSesion
  const revisados = useAnalisisPropios({ limite: 20 })
  const totales = useTotalesPropios()
  const revision = useRevisionWeb(() => {
    revisados.recargar()
    totales.recargar()
  })
  const alVolver = useNavigationType() === 'POP'
  const [texto, setTexto] = useState(() => enlaceTraido(window.location.search))
  const ultimos = agruparActividad(revisados.items, 6)

  function revisar(pedido) {
    setTexto(pedido.texto)
    revision.revisar(pedido)
  }

  function otraCosa() {
    setTexto('')
    revision.mostrar(null)
    volverALaCaja()
  }

  const alLlegar = useEffectEvent(() => {
    const pedido = tomarParaRevisar({ alVolver })
    if (pedido) revisar(pedido)
  })
  useEffect(() => {
    if (cargandoSesion) return undefined
    const espera = window.setTimeout(() => alLlegar(), 0)
    return () => window.clearTimeout(espera)
  }, [cargandoSesion])

  return (
    <div className="slw-inicio">
      <section className="slw-hero" aria-labelledby="slw-titulo">
        <div className="slw-hero-adentro">
          <p className="slw-eti sg-chip">
            <ShieldCheck weight="duotone" aria-hidden="true" />
            {sinCuenta ? 'SafeLink · Gratis y sin cuenta' : 'SafeLink'}
          </p>
          <h1 id="slw-titulo">¿Qué te llegó?</h1>
          <p className="slw-sub">
            Pegá un enlace, un WhatsApp o un correo, o subí un archivo. Te decimos con un color si parece un engaño, por qué
            y qué te conviene hacer.
          </p>
          <CajaRevisar
            texto={texto}
            onTexto={setTexto}
            onRevisar={revisar}
            ocupada={Boolean(revision.revisando)}
            aviso={revision.aviso}
            onAviso={revision.setAviso}
            pista={pistaDe(texto)}
          >
            {revision.revisando ? <Pasos tipo={revision.revisando} /> : null}
          </CajaRevisar>
          {revision.resultado ? null : (
            <p className="slw-faro">
              <span className="slw-faro-personaje">
                <FaroPersonaje cara animo="guino" />
              </span>
              <span>
                <strong>Faro te acompaña.</strong> Después de cada revisión te explica el color en palabras simples y
                qué conviene hacer.
              </span>
            </p>
          )}
        </div>
      </section>
      {revision.resultado ? (
        <div className="slw-resultado">
          <PantallaResultado key={revision.resultado.id} web resultado={revision.resultado} alSubir={revision.alSubir} onCerrar={otraCosa} />
          {sinCuenta ? (
            <p className="slw-sin-guardar">
              <span>
                <strong>Este resultado no se guarda.</strong> Con una cuenta, lo que revisás queda en tu historial, acá y en la
                app.
              </span>
              <CrearCuenta className="sg-boton-sec" />
            </p>
          ) : null}
        </div>
      ) : sinCuenta ? (
        <SinCuenta onProbar={(ejemplo) => revisar({ texto: ejemplo, archivo: null })} />
      ) : (
        <div className="slw-cuerpo">
          <Ultimos
            items={ultimos}
            cargando={revisados.cargando}
            error={revisados.error}
            onReintentar={revisados.recargar}
            onAbrir={(item) => revision.abrir(casoDeRevisado(item))}
          />
          <Actividad totales={totales} />
        </div>
      )}
      {pie}
    </div>
  )
}

const POR_TANDA = 200

const ENTRADA_DE_EJEMPLO = { mensaje: 'whatsapp', correo: 'correo', enlace: 'web' }

const ICONO_ENTRADA = {
  web: ['M10 13.5 13.5 10', 'M8.4 11.6 7 13a3.4 3.4 0 0 0 4.8 4.8l1.4-1.4', 'M15.6 12.4 17 11a3.4 3.4 0 0 0-4.8-4.8L10.8 7.6'],
  qr: ['M4.5 9V6.5a2 2 0 0 1 2-2H9', 'M15 4.5h2.5a2 2 0 0 1 2 2V9', 'M19.5 15v2.5a2 2 0 0 1-2 2H15', 'M9 19.5H6.5a2 2 0 0 1-2-2V15', 'M8 12h8'],
  whatsapp: ['M5 18.5 6.2 15A7 7 0 1 1 9 17.8L5 18.5Z'],
  pdf: ['M7 3.5h7l4 4V20.5H7v-17Z', 'M14 3.5V8h4', 'M9.5 13h5M9.5 16h5'],
  archivo: ['M7 3.5h7l4 4V20.5H7v-17Z', 'M14 3.5V8h4'],
  correo: ['M4 6.5h16v11H4z', 'm4.5 7 7.5 6 7.5-6'],
}

function IconoEntrada({ entrada }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(ICONO_ENTRADA[entrada] ?? ICONO_ENTRADA.web).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

export function HistorialWeb() {
  const [limite, setLimite] = useState(POR_TANDA)
  const revisados = useAnalisisPropios({ limite })
  const totales = useTotalesPropios()
  const [elegido, setFiltro] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [aviso, setAviso] = useState('')
  const [lugar] = useState(() => crearLugar(window))
  const revision = useRevisionWeb(() => {
    revisados.recargar()
    totales.recargar()
  })
  const agrupados = agruparActividad(revisados.items, limite)
  const conteo = revisados.hayMas && totales.total > 0 ? conteoDeTotales(totales) : conteoPorNivel(agrupados)
  const filtros = FILTROS_HISTORIAL.filter((opcion) => opcion.id !== 'gris' || conteo.gris > 0)
  const filtro = filtros.some((opcion) => opcion.id === elegido) ? elegido : 'todos'
  const visibles = buscarEnRevisados(filtrarPorNivel(agrupados, filtro), busqueda)
  const dias = agruparPorDia(visibles, revisados.ahora)

  async function borrar(item) {
    const listo = await borrarAnalisis(item.ids ?? [item.id])
    if (!listo) {
      setAviso('No se pudo borrar. Probá de nuevo en un rato.')
      return
    }
    setAviso('')
    revisados.recargar()
    totales.recargar()
  }

  function abrir(item) {
    lugar.guardar()
    revision.abrir(casoDeRevisado(item))
  }

  function revisarDeNuevo(item) {
    lugar.guardar()
    revision.ejecutar('enlace', item.url)
  }

  function volverALaLista() {
    const destino = lugar.tomar()
    revision.mostrar(null)
    window.requestAnimationFrame(() => irAlLugar(window, destino))
  }

  return (
    <div className="slw-inicio slh">
      <section className="slw-hero" aria-labelledby="slh-titulo">
        <div className="slw-hero-adentro slh-hero">
          <Link className="slw-volver" to="/panel?app=safelink">
            ← Volver a SafeLink
          </Link>
          <p className="slw-eti sg-chip">
            <ShieldCheck weight="duotone" aria-hidden="true" />
            SafeLink · Historial
          </p>
          <h1 id="slh-titulo">Lo que revisaste</h1>
          <p className="slw-sub">
            Todo lo que revisaste en la web y en la app. Tocá una fila para ver por qué dio ese color y preguntarle a Faro.
          </p>
          <div className="slh-contadores" role="group" aria-label="Filtrar por color">
            {filtros.map((opcion) => (
              <button
                key={opcion.id}
                type="button"
                className={`slh-contador slh-contador-${opcion.id}${filtro === opcion.id ? ' slh-contador-activo' : ''}`}
                aria-pressed={filtro === opcion.id}
                onClick={() => setFiltro(opcion.id)}
              >
                <strong>{conteo[opcion.id]}</strong>
                <span>{opcion.etiqueta}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {revision.resultado || revision.revisando ? (
        <div className="slw-resultado">
          {revision.revisando ? (
            <Pasos tipo={revision.revisando} />
          ) : (
            <PantallaResultado
              key={revision.resultado.id}
              web
              resultado={revision.resultado}
              alSubir={revision.alSubir}
              onCerrar={volverALaLista}
              otra="Volver al historial"
            />
          )}
        </div>
      ) : (
        <div className="slh-cuerpo">
          <div className="slh-barra">
            <label className="slh-buscar">
              <Icono nombre="buscar" />
              <span className="visualmente-oculto">Buscar en el historial</span>
              <input type="search" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} placeholder="Buscar un sitio, un mensaje o un correo" />
            </label>
            {agrupados.length > 0 ? (
              <span className="slh-cantidad">
                {visibles.length === 1 ? '1 resultado' : `${visibles.length} resultados`}
              </span>
            ) : null}
          </div>

          {aviso || revision.aviso ? (
            <AvisoALaVista className="slw-aviso">{aviso || revision.aviso}</AvisoALaVista>
          ) : null}

          {revisados.cargando ? (
            <p className="slw-nota">Buscando tus revisiones…</p>
          ) : revisados.error && agrupados.length === 0 ? (
            <NoSeLeyeron onReintentar={revisados.recargar} />
          ) : agrupados.length === 0 ? (
            <section className="slh-vacio">
              <FaroPersonaje className="slh-vacio-faro" brazos="saluda" />
              <div>
                <h2>Todavía no revisaste nada</h2>
                <p>Cuando revises un enlace, un mensaje, un correo o un archivo, va a aparecer acá, ordenado por día.</p>
                <Link className="slh-boton" to="/panel?app=safelink">
                  Revisar algo
                </Link>
              </div>
            </section>
          ) : visibles.length === 0 ? (
            <section className="slh-vacio slh-vacio-chico">
              <FaroPersonaje className="slh-vacio-faro" animo="dudando" />
              <div>
                <h2>No hay nada con ese filtro</h2>
                <p>Probá con otro color o con otra palabra.</p>
              </div>
            </section>
          ) : (
            dias.map((dia) => (
              <section key={dia.titulo} className="slh-dia" aria-label={dia.titulo}>
                <h2>{dia.titulo}</h2>
                <ul>
                  {dia.items.map((item) => {
                    const motivo = motivoCorto(item)
                    return (
                      <li key={item.id} className={`slh-fila slh-fila-${item.nivelRiesgo ?? 'gris'}`}>
                        <button type="button" className="slh-abrir" onClick={() => abrir(item)}>
                          <span className="slh-icono">
                            <IconoEntrada entrada={item.entrada} />
                          </span>
                          <span className="slh-texto">
                            <span className={item.host ? 'slh-que slh-que-url' : 'slh-que'}>
                              <strong>{item.titulo}</strong>
                              {item.ruta ? <span>{item.ruta}</span> : null}
                            </span>
                            {motivo ? <span className="slh-motivo">{motivo}</span> : null}
                          </span>
                          <span className="slh-meta">
                            <ChipEstado nivel={item.nivel} />
                            <span>
                              {detalleDe(item)} · {horaDe(item.fecha)}
                            </span>
                          </span>
                        </button>
                        <span className="slh-acciones">
                          {(item.entrada === 'web' || item.entrada === 'qr') && item.url ? (
                            <button type="button" title="Revisar de nuevo" aria-label={`Revisar de nuevo ${item.titulo}`} onClick={() => revisarDeNuevo(item)}>
                              <Icono nombre="otra" />
                            </button>
                          ) : null}
                          <button type="button" title="Borrar" aria-label={`Borrar ${item.titulo}`} className="slw-accion-borrar" onClick={() => borrar(item)}>
                            <Icono nombre="borrar" />
                          </button>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))
          )}

          {agrupados.length > 0 && revisados.error ? (
            <NoSeLeyeron onReintentar={revisados.recargar} />
          ) : revisados.hayMas ? (
            <div className="slh-mas">
              <p className="slw-nota">Estás viendo las últimas {revisados.items.length} revisiones.</p>
              <button type="button" className="sg-boton-sec" disabled={revisados.cargandoMas} onClick={() => setLimite((actual) => actual + POR_TANDA)}>
                {revisados.cargandoMas ? 'Buscando…' : 'Ver más antiguas'}
              </button>
            </div>
          ) : null}

          <section className="slh-reportes" aria-labelledby="slw-reportes-titulo">
            <h2 id="slw-reportes-titulo">Tus reportes</h2>
            <p className="slw-nota">Lo que nos avisaste y en qué quedó.</p>
            <MisReportes />
          </section>
        </div>
      )}
    </div>
  )
}
