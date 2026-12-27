import { ChatCircleText } from '@phosphor-icons/react/dist/csr/ChatCircleText'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { FileText } from '@phosphor-icons/react/dist/csr/FileText'
import { Flag } from '@phosphor-icons/react/dist/csr/Flag'
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigationType, useSearchParams } from 'react-router'
import AvisoALaVista from '../components/AvisoALaVista.jsx'
import FaroPersonaje from '../components/FaroPersonaje.jsx'
import FilaActividad, { ListaActividad } from '../components/FilaActividad.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import { DibujoRevisar } from '../components/Ilustraciones.jsx'
import Resultado from '../components/Resultado.jsx'
import { agruparActividad } from '../lib/agruparActividad.js'
import { crearLugar, irAlLugar } from '../lib/irAlLugar.js'
import { avisoDeCopiado, leerCopiado } from '../lib/leerCopiado.js'
import { olvidarCopiado, usePortapapeles } from '../lib/portapapeles.js'
import { haceCuanto, partesDeTotales, tramosDelAnillo } from '../lib/revisados.js'
import {
  agruparPorDia,
  avisoDelResultado,
  FILTROS,
  filtrarPorNivel,
  NOMBRE_TIPO,
  pasoEn,
  pasosRevision,
  tipoDeEntrada,
  titularActividad,
} from '../lib/safelinkApp.js'
import { casoDeRevisado } from '../lib/revisarSafeLink.js'
import { tomarParaRevisar } from '../lib/revisionPendiente.js'
import { borrarAnalisis, useAnalisisPropios, useTotalesPropios } from '../lib/useAnalisisPropios.js'
import { useAtras } from '../lib/useAtras.js'
import { useFotoDelSitio } from '../lib/useFotoDelSitio.js'
import { useRevision } from '../lib/useRevision.js'
import { useSesion } from '../lib/useSesion.js'
import { tipoDeVista } from '../lib/vistaPrevia.js'
import './SafeLink.css'

function Icono({ nombre }) {
  const trazo = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }

  if (nombre === 'pegar') {
    return (
      <svg {...trazo}>
        <path d="M9 4.5h6a1 1 0 0 1 1 1V7H8V5.5a1 1 0 0 1 1-1Z" />
        <path d="M8 7H6.5A1.5 1.5 0 0 0 5 8.5v10A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-10A1.5 1.5 0 0 0 17.5 7H16" />
      </svg>
    )
  }

  if (nombre === 'archivo') {
    return (
      <svg {...trazo}>
        <path d="M7 3.5h7l4 4V20.5H7v-17Z" />
        <path d="M14 3.5V8h4" />
        <path d="M12 17v-6M9.5 13.5 12 11l2.5 2.5" />
      </svg>
    )
  }

  if (nombre === 'tilde') {
    return (
      <svg {...trazo}>
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    )
  }

  if (nombre === 'faro') {
    return (
      <svg {...trazo}>
        <path d="M6 5.5h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H10l-4 3v-3a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z" />
        <path d="M9 11h.01M12 11h.01M15 11h.01" />
      </svg>
    )
  }

  return null
}

function SimboloNivel({ clave }) {
  const trazo = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2.6',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  if (clave === 'peligroso') {
    return (
      <svg {...trazo}>
        <path d="m7 7 10 10M17 7 7 17" />
      </svg>
    )
  }
  if (clave === 'sospechoso') {
    return (
      <svg {...trazo}>
        <path d="M12 6v8M12 18h.01" />
      </svg>
    )
  }
  if (clave === 'sin_verificar') {
    return (
      <svg {...trazo}>
        <path d="M9.5 9a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17h.01" />
      </svg>
    )
  }
  return (
    <svg {...trazo}>
      <path d="m6 12.5 4 4L18 8" />
    </svg>
  )
}

export function Pasos({ tipo }) {
  const [pasado, setPasado] = useState(0)

  useEffect(() => {
    const inicio = Date.now()
    const reloj = window.setInterval(() => setPasado(Date.now() - inicio), 200)
    return () => window.clearInterval(reloj)
  }, [])

  const actual = pasoEn(tipo, pasado)
  return (
    <div className="slapp-pasos" role="status" aria-live="polite">
      <p className="slapp-pasos-titulo">Revisando {NOMBRE_TIPO[tipo] ?? 'lo que pegaste'}…</p>
      <ol>
        {pasosRevision(tipo).map((paso, indice) => (
          <li
            key={paso}
            className={
              indice < actual.indice ? 'slapp-paso-hecho' : indice === actual.indice ? 'slapp-paso-actual' : undefined
            }
          >
            <span className="slapp-paso-marca" aria-hidden="true">
              {indice < actual.indice ? <Icono nombre="tilde" /> : null}
            </span>
            {paso}
          </li>
        ))}
      </ol>
    </div>
  )
}

const POR_TANDA = 60

const TIPOS = [
  { id: 'enlace', etiqueta: 'Enlace', icono: LinkSimple },
  { id: 'mensaje', etiqueta: 'WhatsApp o SMS', icono: ChatCircleText },
  { id: 'correo', etiqueta: 'Correo', icono: EnvelopeSimple },
  { id: 'archivo', etiqueta: 'PDF o archivo', icono: FileText },
]

function Tipos({ detectado }) {
  return (
    <ul className="slapp-tipos" aria-label="Qué podés revisar">
      {TIPOS.map(({ id, etiqueta, icono: IconoTipo }) => (
        <li key={id} className={detectado === id ? 'slapp-tipo slapp-tipo-activo' : 'slapp-tipo'}>
          <IconoTipo weight={detectado === id ? 'fill' : 'duotone'} aria-hidden="true" />
          {etiqueta}
        </li>
      ))}
    </ul>
  )
}

function Actividad({ totales }) {
  const partes = partesDeTotales(totales)
  const tramos = tramosDelAnillo(partes)
  if (totales.cargando || partes.length === 0) return null

  return (
    <section className="slapp-actividad" aria-labelledby="slapp-actividad-titulo">
      <div className="slapp-anillo" aria-hidden="true">
        <svg viewBox="0 0 120 120">
          <circle className="slapp-anillo-pista" cx="60" cy="60" r="48" pathLength="100" />
          {tramos.map((tramo) => (
            <circle
              key={tramo.id}
              className={`slapp-anillo-tramo slapp-nivel-${tramo.id}`}
              cx="60"
              cy="60"
              r="48"
              pathLength="100"
              strokeDasharray={`${tramo.largo} ${100 - tramo.largo}`}
              strokeDashoffset={-tramo.desde}
            />
          ))}
        </svg>
        <strong>{totales.total}</strong>
      </div>
      <div className="slapp-actividad-texto">
        <h2 id="slapp-actividad-titulo">{titularActividad(totales)}</h2>
        <p className="visualmente-oculto">
          Revisaste {totales.total === 1 ? '1 cosa' : `${totales.total} cosas`}.
        </p>
        <ul className="slapp-leyenda">
          {partes.map((parte) => (
            <li key={parte.id} className={`slapp-nivel-${parte.id}`}>
              <span className="slapp-leyenda-punto" aria-hidden="true" />
              <strong>{parte.cantidad}</strong> {parte.etiqueta}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function PantallaResultado({ resultado, onCerrar, onAtras = onCerrar, alSubir, otra = 'Revisar otra cosa', antes = null, web = false }) {
  const contenedor = useRef(null)
  const captura = useFotoDelSitio(resultado.caso, { alSubir })
  const { resultado: caso } = captura
  const aviso = avisoDelResultado(caso, resultado.subtitulo)
  const conVista = Boolean(antes || captura.direccion || tipoDeVista(caso))
  const detalle = {
    casoId: resultado.id,
    resultado: caso,
    canal: resultado.canal,
    subtitulo: resultado.subtitulo,
    onNoAbrir: onCerrar,
    otra,
    captura,
    antes,
  }

  useAtras(!web, onAtras)
  useLayoutEffect(() => {
    if (!web) window.scrollTo(0, 0)
  }, [web])

  if (web) return <Resultado variante="web" {...detalle} />

  function abrirFaro() {
    const raiz = contenedor.current
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    raiz?.querySelector('.faro-abrir')?.click()
    window.requestAnimationFrame(() =>
      raiz?.querySelector('.faro')?.scrollIntoView({ block: 'start', behavior: quieto ? 'auto' : 'smooth' }),
    )
  }

  return (
    <div ref={contenedor} className={`slapp slapp-resultado slapp-resultado-${aviso.clave}${conVista ? ' slapp-resultado-con-vista' : ''}`}>
      <h1 className="visualmente-oculto">Resultado de SafeLink</h1>
      <div className="slapp-resultado-hero" aria-hidden="true">
        <span className="slapp-resultado-simbolo">
          <SimboloNivel clave={aviso.clave} />
        </span>
        <p className="slapp-resultado-sello">{aviso.sello}</p>
        <p className="slapp-resultado-frase">{aviso.frase}</p>
        {aviso.que ? (
          <p className={resultado.subtitulo ? 'slapp-resultado-que' : 'slapp-resultado-que slapp-resultado-direccion'}>
            {aviso.que}
          </p>
        ) : null}
        {aviso.porque ? <p className="slapp-resultado-porque">{aviso.porque}</p> : null}
        <span className="slapp-resultado-mas">
          Deslizá para ver más
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </div>
      <Resultado {...detalle} />
      <div className="slapp-resultado-barra">
        <button type="button" className="slapp-resultado-faro" onClick={abrirFaro}>
          <Icono nombre="faro" />
          Preguntale a Faro
        </button>
        <button type="button" className="slapp-resultado-otro" onClick={onCerrar}>
          {otra}
        </button>
      </div>
    </div>
  )
}

function NoSeLeyeron({ onReintentar }) {
  return (
    <p className="slapp-vacio" role="status">
      No pudimos leer tus revisiones.{' '}
      <button type="button" className="slapp-reintentar" onClick={onReintentar}>
        Probar de nuevo
      </button>
    </p>
  )
}

function SafeLink() {
  const archivoRef = useRef(null)
  const campo = useRef(null)
  const [lugar] = useState(() => crearLugar(window))
  const [entrada, setEntrada] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const { sesion, cargando: cargandoSesion } = useSesion()
  const [parametros, setParametros] = useSearchParams()
  const compartido = parametros.get('compartido')
  const [limite, setLimite] = useState(POR_TANDA)
  const revisados = useAnalisisPropios({ limite })
  const totales = useTotalesPropios()
  const { ejecutar, revisando, resultado, mostrar, alSubir, aviso, setAviso } = useRevision({
    alGuardar: () => {
      revisados.recargar()
      totales.recargar()
    },
  })
  const portapapeles = usePortapapeles()
  const detectado = tipoDeEntrada(entrada)
  const agrupados = agruparActividad(revisados.items, limite)
  const filtrados = filtrarPorNivel(agrupados, filtro)
  const dias = agruparPorDia(filtrados, revisados.ahora)

  function revisarTexto(texto) {
    const tipo = tipoDeEntrada(texto)
    if (!tipo) {
      setAviso('Pegá algo para revisarlo.')
      return
    }
    ejecutar(tipo, texto.trim())
  }

  const alCompartir = useEffectEvent((texto) => {
    setParametros({}, { replace: true })
    setEntrada(texto.trim())
    revisarTexto(texto)
  })

  useEffect(() => {
    if (cargandoSesion || !compartido?.trim()) return undefined
    const espera = window.setTimeout(() => alCompartir(compartido), 0)
    return () => window.clearTimeout(espera)
  }, [compartido, cargandoSesion])

  const alVolver = useNavigationType() === 'POP'
  const alLlegar = useEffectEvent(() => {
    const pedido = tomarParaRevisar({ alVolver })
    if (!pedido) return
    setEntrada(pedido.texto)
    if (pedido.archivo) ejecutar('archivo', '', pedido.archivo)
    else revisarTexto(pedido.texto)
  })

  useEffect(() => {
    if (cargandoSesion) return undefined
    const espera = window.setTimeout(() => alLlegar(), 0)
    return () => window.clearTimeout(espera)
  }, [cargandoSesion])

  async function pegarYRevisar() {
    const { texto: copiado, leido } = await leerCopiado()
    const ofrecido = portapapeles.enlace ?? ''
    const texto = leido ? copiado.trim() : ofrecido
    if (!texto) {
      setAviso(avisoDeCopiado({ leido, tactil: true }))
      if (!leido) campo.current?.focus()
      return
    }
    if (ofrecido && texto.includes(ofrecido)) olvidarCopiado()
    setEntrada(texto)
    revisarTexto(texto)
  }

  function abrirRevisado(item) {
    lugar.guardar()
    mostrar(casoDeRevisado(item))
  }

  function revisarDeNuevo(item) {
    lugar.guardar()
    window.scrollTo(0, 0)
    ejecutar('enlace', item.url)
  }

  function cerrarResultado({ alVolver = false } = {}) {
    const guardado = lugar.tomar()
    const destino = alVolver ? guardado : 0
    mostrar(null)
    if (!alVolver) setEntrada('')
    window.requestAnimationFrame(() => irAlLugar(window, destino))
  }

  function revisar(evento) {
    evento.preventDefault()
    revisarTexto(entrada)
  }

  async function borrar(item) {
    const listo = await borrarAnalisis(item.ids ?? [item.id])
    if (!listo) {
      setAviso('No se pudo borrar. Probá de nuevo en un rato.')
      return
    }
    revisados.recargar()
    totales.recargar()
  }

  function accionesDe(item) {
    if (!sesion) return null
    const acciones = []
    if ((item.entrada === 'web' || item.entrada === 'qr') && item.url) {
      acciones.push({ etiqueta: 'Revisar de nuevo', tono: 'otra', onClick: () => revisarDeNuevo(item) })
    }
    acciones.push({ etiqueta: 'Borrar', tono: 'borrar', onClick: () => borrar(item) })
    return acciones
  }

  if (resultado) {
    return (
      <PantallaResultado
        key={resultado.id}
        resultado={resultado}
        alSubir={alSubir}
        onCerrar={() => cerrarResultado()}
        onAtras={() => cerrarResultado({ alVolver: true })}
      />
    )
  }

  return (
    <form className="slapp" onSubmit={revisar}>
      <h1 className="visualmente-oculto">Revisar con SafeLink</h1>
      <button type="button" className="slapp-pegar-grande" onClick={pegarYRevisar} disabled={Boolean(revisando)}>
        <span className="slapp-pegar-texto">
          <span className="slapp-pegar-icono">
            <Icono nombre="pegar" />
          </span>
          <strong>Pegar lo que copiaste</strong>
          <span>{portapapeles.enlace || 'Te decimos el color al toque.'}</span>
        </span>
        <DibujoRevisar className="slapp-pegar-dibujo" />
      </button>

      <div className="slapp-entrada">
        <label>
          <span className="slapp-etiqueta">O escribilo acá</span>
          <textarea
            ref={campo}
            value={entrada}
            onChange={(evento) => {
              setEntrada(evento.target.value)
              if (aviso) setAviso('')
            }}
            placeholder="Un enlace, un WhatsApp o un correo"
            rows={3}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck="false"
          />
        </label>
        <Tipos detectado={detectado} />
        {detectado ? (
          <p className="visualmente-oculto" role="status">
            Parece {NOMBRE_TIPO[detectado]}
          </p>
        ) : null}
      </div>

      {aviso ? (
        <AvisoALaVista className="slapp-aviso">{aviso}</AvisoALaVista>
      ) : null}

      {revisando ? (
        <Pasos tipo={revisando} />
      ) : (
        <div className="slapp-botones">
          <button type="submit" className="slapp-revisar" disabled={!detectado}>
            Revisar
          </button>
          <input
            ref={archivoRef}
            className="slapp-archivo-input"
            type="file"
            aria-hidden="true"
            tabIndex={-1}
            onChange={(evento) => {
              const elegido = evento.target.files?.[0]
              evento.target.value = ''
              if (elegido) ejecutar('archivo', '', elegido)
            }}
          />
          <button type="button" className="slapp-subir" onClick={() => archivoRef.current?.click()}>
            <Icono nombre="archivo" />
            Subir un archivo
          </button>
        </div>
      )}

      {sesion ? <Actividad totales={totales} /> : null}

      <section className="slapp-bloque" aria-labelledby="slapp-ultimos">
        <h2 id="slapp-ultimos">Lo que revisaste</h2>
        {agrupados.length > 0 ? (
          <div className="slapp-filtros" role="group" aria-label="Filtrar por color">
            {FILTROS.map((opcion) => (
              <button
                key={opcion.id}
                type="button"
                className={`slapp-filtro slapp-filtro-${opcion.id}${filtro === opcion.id ? ' slapp-filtro-activo' : ''}`}
                aria-pressed={filtro === opcion.id}
                onClick={() => setFiltro(opcion.id)}
              >
                {opcion.etiqueta}
              </button>
            ))}
          </div>
        ) : null}
        {revisados.cargando ? (
          <p className="slapp-vacio">Buscando tus revisiones…</p>
        ) : revisados.error && agrupados.length === 0 ? (
          <NoSeLeyeron onReintentar={revisados.recargar} />
        ) : agrupados.length === 0 ? (
          <div className="slapp-vacio slapp-vacio-dibujo">
            <FaroPersonaje className="slapp-vacio-faro" />
            <div>
              <p className="slapp-vacio-titulo">
                {sesion ? 'Todavía no revisaste nada.' : 'Sin cuenta, lo que revisás no se guarda.'}
              </p>
              <p>Probá con el enlace de un SMS, un WhatsApp que te pide datos o un archivo.</p>
            </div>
          </div>
        ) : filtrados.length === 0 ? (
          <p className="slapp-vacio">No hay revisiones con ese color.</p>
        ) : (
          <>
            {dias.map((dia) => (
              <div key={dia.titulo} className="slapp-dia">
                <h3>{dia.titulo}</h3>
                <ListaActividad>
                  {dia.items.map((item) => (
                    <FilaActividad
                      key={item.id}
                      item={item}
                      cuando={haceCuanto(item.fecha, revisados.ahora)}
                      onClick={() => abrirRevisado(item)}
                      acciones={accionesDe(item)}
                    />
                  ))}
                </ListaActividad>
              </div>
            ))}
            {sesion ? <p className="slapp-ayuda">Deslizá una fila hacia la izquierda para borrarla o revisarla de nuevo.</p> : null}
          </>
        )}
        {revisados.error && agrupados.length > 0 ? (
          <NoSeLeyeron onReintentar={revisados.recargar} />
        ) : revisados.hayMas ? (
          <button type="button" className="slapp-mas" disabled={revisados.cargandoMas} onClick={() => setLimite((actual) => actual + POR_TANDA)}>
            {revisados.cargandoMas ? 'Buscando…' : 'Ver más antiguas'}
          </button>
        ) : null}
      </section>
      {sesion ? (
        <Link className="slapp-reportes" to="/perfil/reportes">
          <IconoDuo icono={Flag} tamano="chico" />
          <span className="slapp-reportes-texto">
            <strong>Tus reportes</strong>
            <small>Lo que nos avisaste y en qué quedó</small>
          </span>
          <span aria-hidden="true">›</span>
        </Link>
      ) : null}
    </form>
  )
}

export default SafeLink
