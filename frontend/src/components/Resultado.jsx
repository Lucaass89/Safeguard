import { Bank } from '@phosphor-icons/react/dist/csr/Bank'
import { CreditCard } from '@phosphor-icons/react/dist/csr/CreditCard'
import { DeviceMobileCamera } from '@phosphor-icons/react/dist/csr/DeviceMobileCamera'
import { HandCoins } from '@phosphor-icons/react/dist/csr/HandCoins'
import { IdentificationCard } from '@phosphor-icons/react/dist/csr/IdentificationCard'
import { Key } from '@phosphor-icons/react/dist/csr/Key'
import { Password } from '@phosphor-icons/react/dist/csr/Password'
import { Fragment, useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { motivosLimpios } from '../lib/analisis.js'
import { consejoDe } from '../lib/consejos.js'
import { copiarTexto } from '../lib/copiar.js'
import { pedidosDe } from '../lib/engano.js'
import { sinMoverse } from '../lib/irAlLugar.js'
import { numerosDe } from '../lib/marcasVista.js'
import { pistasDominio } from '../lib/pistasDominio.js'
import { claveReporte } from '../lib/reporteError.js'
import { motivosCortos, notaSinContenido, porQueSinVerificar, textoAlerta, veredictoDe } from '../lib/veredicto.js'
import { tipoDeVista } from '../lib/vistaPrevia.js'
import AvisoALaVista from './AvisoALaVista.jsx'
import CadenaEnlace from './CadenaEnlace.jsx'
import DiferenciaDominio, { DominioMarcado } from './DiferenciaDominio.jsx'
import Faro from './Faro.jsx'
import ReportarError from './ReportarError.jsx'
import VistaPrevia from './VistaPrevia.jsx'
import './Resultado.css'
import './ResultadoWeb.css'

const SELLO = {
  peligroso: 'Rojo',
  sospechoso: 'Amarillo',
  seguro: 'Verde',
  sin_senales: 'Verde',
  sin_verificar: 'Gris',
}

const TRAZO = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.8',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

function IconoVeredicto({ clave }) {
  if (clave === 'seguro') {
    return (
      <svg {...TRAZO}>
        <path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6l7-2.5Z" />
        <path d="m8.8 12.2 2.2 2.2 4.4-4.6" />
      </svg>
    )
  }
  if (clave === 'sin_senales') {
    return (
      <svg {...TRAZO}>
        <circle cx="12" cy="12" r="8" />
        <path d="m8.5 12.2 2.3 2.3 4.7-5" />
      </svg>
    )
  }
  if (clave === 'sospechoso') {
    return (
      <svg {...TRAZO}>
        <path d="M12 4.5 20 19H4L12 4.5Z" />
        <path d="M12 10v4.2" />
        <path d="M12 16.8h.01" />
      </svg>
    )
  }
  if (clave === 'peligroso') {
    return (
      <svg {...TRAZO}>
        <path d="M8.7 3.5h6.6l5.2 5.2v6.6l-5.2 5.2H8.7l-5.2-5.2V8.7l5.2-5.2Z" />
        <path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6" />
      </svg>
    )
  }
  return (
    <svg {...TRAZO}>
      <circle cx="12" cy="12" r="8" />
      <path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 2-2.2 3.3" />
      <path d="M12 16.8h.01" />
    </svg>
  )
}

function DireccionMarcada({ dominio, motivos }) {
  return (
    <p className="vweb-url">
      <span className="visualmente-oculto">{dominio}</span>
      <span aria-hidden="true">
        {pistasDominio(dominio, motivos).map((tramo, indice) =>
          tramo.numero ? (
            <mark key={indice} data-numero={tramo.numero}>
              {tramo.texto}
            </mark>
          ) : (
            <Fragment key={indice}>{tramo.texto}</Fragment>
          ),
        )}
      </span>
    </p>
  )
}

const ICONO_PEDIDO = {
  codigo: Password,
  clave: Key,
  tarjeta: CreditCard,
  control: DeviceMobileCamera,
  cuenta: Bank,
  plata: HandCoins,
  datos: IdentificationCard,
}

function Pedidos({ resultado, className }) {
  const pedidos = pedidosDe(resultado)
  if (!pedidos.length) return null
  return (
    <ul className={className} aria-label="Lo que te pide">
      {pedidos.map(({ id, texto }) => {
        const Icono = ICONO_PEDIDO[id]
        return (
          <li key={id}>
            <Icono weight="duotone" aria-hidden="true" />
            {texto}
          </li>
        )
      })}
    </ul>
  )
}

function Tarjeta({ resultado, canal, subtitulo, casoId, porQue, conFaro, onNoAbrir, otra = 'Revisar otra cosa', variante, captura, antes, children }) {
  const tituloId = useId()
  const titulo = useRef(null)
  const [verTodos, setVerTodos] = useState(false)
  const [reportando, setReportando] = useState(false)
  const [reportado, setReportado] = useState(false)
  const [aviso, setAviso] = useState('')

  const { nivel } = resultado
  const veredicto = veredictoDe(resultado)
  const causa = porQue ?? porQueSinVerificar(resultado)
  const nota = porQue ? null : notaSinContenido(resultado)
  const todos = motivosLimpios(resultado.motivos)
  const { visibles, ocultos, repetidos } = motivosCortos(todos, {
    abierto: verTodos,
    conCausa: Boolean(causa),
    senales: resultado.senales,
    sinContenido: Boolean(nota),
  })
  const numeros = numerosDe(visibles, repetidos)
  const conDibujo = Boolean(tipoDeVista(resultado))
  const previa = <VistaPrevia resultado={resultado} numeros={numeros} captura={captura} />
  const diferencia = resultado.diferencia && todos.includes(resultado.diferencia.frase) ? resultado.diferencia : null
  const dominio = resultado.dominioDestino ?? resultado.dominio
  const linea = subtitulo ?? dominio
  const caso = { nivel, url: resultado.url, dominio: dominio === 'whatsapp' ? null : dominio, canal, motivos: todos }

  useEffect(() => {
    titulo.current?.focus({ preventScroll: true })
  }, [])

  async function compartir() {
    const texto = textoAlerta(resultado, veredicto.titulo)
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Alerta de SafeLink', text: texto })
        return
      } catch (error) {
        if (error?.name === 'AbortError') return
      }
    }
    const copiado = await copiarTexto(texto)
    setAviso(copiado ? 'Copiamos la alerta para que la compartas.' : 'No se pudo compartir desde este navegador.')
  }

  const faro = conFaro ? (
    <Faro
      casoId={casoId ?? claveReporte(caso)}
      nivel={nivel}
      motivos={todos}
      caso={{
        url: resultado.url || '',
        dominio: caso.dominio || '',
        puntuacion: typeof resultado.puntuacion === 'number' ? resultado.puntuacion : null,
        canal: canal || '',
        titulo: veredicto.titulo,
        senales: resultado.senales ?? [],
        virusTotal: resultado.virusTotal ?? null,
        sinContenido: Boolean(nota),
        registradoEn: resultado.registradoEn ?? null,
        edadDias: Number.isFinite(resultado.edadDias) ? resultado.edadDias : null,
        destino: resultado.destino ?? null,
        falloAlSeguir: resultado.falloAlSeguir ?? null,
        contenidoRevisado: resultado.contenidoRevisado === true,
      }}
    />
  ) : null

  const verMas =
    ocultos > 0 ? (
      <button
        type="button"
        className={variante === 'web' ? 'vweb-ver' : 'veredicto-ver'}
        aria-expanded={verTodos}
        onClick={(evento) => (verTodos ? sinMoverse(evento.currentTarget, () => flushSync(() => setVerTodos(false)), window) : setVerTodos(true))}
      >
        {verTodos ? 'Ver menos motivos' : `Ver ${ocultos === 1 ? 'otro motivo' : `${ocultos} motivos más`}`}
      </button>
    ) : null

  const reporte = reportando ? (
    <ReportarError
      caso={caso}
      onCancelar={() => setReportando(false)}
      onEnviado={() => {
        setReportando(false)
        setReportado(true)
        setAviso('Gracias. Una persona lo va a revisar; el resultado no cambia solo.')
      }}
    />
  ) : null

  if (variante === 'web') {
    return (
      <article className={`vweb vweb-${veredicto.clave}`} aria-labelledby={tituloId}>
        <div className="vweb-campo">
          <div className="vweb-campo-fijo">
            <span className="vweb-sello">
              <IconoVeredicto clave={veredicto.clave} />
              {SELLO[veredicto.clave]}
            </span>
            <h2 id={tituloId} ref={titulo} tabIndex={-1} className="vweb-titulo">
              {veredicto.titulo}
            </h2>
            {causa && veredicto.clave === 'sin_verificar' ? <p className="vweb-causa">{causa}</p> : null}
            <Pedidos resultado={resultado} className="vweb-pide" />
            <p className="vweb-consejo">{consejoDe(resultado)}</p>
            <div className="vweb-acciones">
              <button type="button" className="vweb-boton vweb-boton-claro" onClick={onNoAbrir}>
                {otra}
              </button>
              <button type="button" className="vweb-boton" onClick={compartir}>
                Compartir alerta
              </button>
              <button
                type="button"
                className="vweb-boton"
                aria-expanded={reportando}
                disabled={reportado}
                onClick={() => setReportando(!reportando)}
              >
                {reportado ? 'Reportado' : 'Reportar'}
              </button>
            </div>
          </div>
        </div>

        <div className="vweb-detalle">
          {reporte}
          {aviso ? <AvisoALaVista className="vweb-aviso">{aviso}</AvisoALaVista> : null}
          {antes}
          {linea && !conDibujo && !(antes && subtitulo) ? (
            <div>
              <p className="vweb-rotulo">{subtitulo ? 'Lo que revisaste' : 'La dirección'}</p>
              {subtitulo ? <p className="vweb-resumen">{linea}</p> : <DireccionMarcada dominio={linea} motivos={visibles} />}
            </div>
          ) : null}
          {previa}
          {diferencia ? <DiferenciaDominio diferencia={diferencia} /> : null}
          {visibles.length > 0 ? (
            <div>
              <p className="vweb-rotulo">{nivel === 'verde' ? 'Qué miramos' : 'Por qué'}</p>
              <ol className="vweb-motivos">
                {visibles.map((motivo) => (
                  <li key={motivo}>{motivo}</li>
                ))}
              </ol>
              {verMas}
            </div>
          ) : null}
          {causa && veredicto.clave !== 'sin_verificar' ? <p className="vweb-nota">{causa}</p> : null}
          {nota ? <p className="vweb-nota">{nota}</p> : null}
          <CadenaEnlace cadena={resultado.cadena} cortada={Boolean(resultado.falloAlSeguir)} />
          {children}
          {faro ? (
            <div className="vweb-faro">
              <p>¿Te quedó una duda o ya entraste? Faro te explica este caso y qué conviene hacer.</p>
              {faro}
            </div>
          ) : null}
        </div>
      </article>
    )
  }

  return (
    <article className={`veredicto veredicto-${veredicto.clave}`} aria-labelledby={tituloId}>
      <div className="veredicto-cabeza">
        <span className="veredicto-icono">
          <IconoVeredicto clave={veredicto.clave} />
        </span>
        <div className="veredicto-nombre">
          <h2 id={tituloId} ref={titulo} tabIndex={-1}>
            {veredicto.titulo}
          </h2>
          {(diferencia || linea) && (
            <p className="veredicto-dominio">{diferencia ? <DominioMarcado tramos={diferencia.visto} /> : linea}</p>
          )}
        </div>
        {faro}
      </div>

      {causa && veredicto.clave === 'sin_verificar' && <p className="veredicto-causa">{causa}</p>}
      <Pedidos resultado={resultado} className="veredicto-pide" />
      <p className="veredicto-consejo">{consejoDe(resultado)}</p>
      {antes}
      {previa}
      {diferencia && <DiferenciaDominio diferencia={diferencia} />}

      {visibles.length > 0 && (
        <div className="veredicto-porque">
          <h3>{nivel === 'verde' ? 'Qué miramos' : 'Por qué'}</h3>
          <ol className="veredicto-motivos">
            {visibles.map((motivo) => (
              <li key={motivo}>{motivo}</li>
            ))}
          </ol>
          {verMas}
        </div>
      )}

      {causa && veredicto.clave !== 'sin_verificar' && <p className="veredicto-nota">{causa}</p>}
      {nota && <p className="veredicto-nota">{nota}</p>}

      <CadenaEnlace cadena={resultado.cadena} cortada={Boolean(resultado.falloAlSeguir)} />
      {children}

      <div className="veredicto-acciones">
        <button type="button" className="veredicto-boton veredicto-boton-principal" onClick={onNoAbrir}>
          {resultado.contenido === 'mensaje' || resultado.contenido === 'qr' ? 'Listo' : 'No abrir'}
        </button>
        <button
          type="button"
          className="veredicto-boton veredicto-boton-tonal"
          aria-expanded={reportando}
          disabled={reportado}
          onClick={() => setReportando(!reportando)}
        >
          {reportado ? 'Reportado' : 'Reportar'}
        </button>
        <button type="button" className="veredicto-boton veredicto-boton-borde" onClick={compartir}>
          Compartir alerta
        </button>
      </div>

      {reporte}
      {aviso && <AvisoALaVista className="veredicto-aviso">{aviso}</AvisoALaVista>}
    </article>
  )
}

function Resultado({ resultado, conFaro = true, ...resto }) {
  const clave = resto.casoId ?? claveReporte(resultado)
  return <Tarjeta key={clave} resultado={resultado} conFaro={conFaro} {...resto} />
}

export default Resultado
