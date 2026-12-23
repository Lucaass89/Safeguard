import { Camera } from '@phosphor-icons/react/dist/csr/Camera'
import { CameraSlash } from '@phosphor-icons/react/dist/csr/CameraSlash'
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { FileArrowDown } from '@phosphor-icons/react/dist/csr/FileArrowDown'
import { GlobeSimple } from '@phosphor-icons/react/dist/csr/GlobeSimple'
import { MagnifyingGlassPlus } from '@phosphor-icons/react/dist/csr/MagnifyingGlassPlus'
import { Warning } from '@phosphor-icons/react/dist/csr/Warning'
import { useEffect, useId, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { convieneRepetir, textoDeFallo } from '../lib/capturaSitio.js'
import { fichaDelSitio, zonasDeLaFoto } from '../lib/fichaSitio.js'
import { ingresoDesde } from '../lib/revisionPendiente.js'
import { partesDelHost, textoDeEspera } from '../lib/vistaPrevia.js'
import FaroPersonaje from './FaroPersonaje.jsx'
import VisorGrande from './VisorGrande.jsx'
import Zonas from './Zonas.jsx'

const SIN_SERVICIO = new Set(['sin_funcion', 'sin_configurar'])
const ES_UNA_FOTO = 'Es una foto que sacamos nosotros: tu aparato no entró al sitio.'

function Host({ direccion }) {
  const { sub, dominio } = partesDelHost(direccion)
  return (
    <span className="vpr-host">
      {sub ? <span className="vpr-host-sub">{sub}</span> : null}
      <strong>{dominio}</strong>
    </span>
  )
}

function Espera() {
  const [pasado, setPasado] = useState(0)

  useEffect(() => {
    const inicio = Date.now()
    const reloj = window.setInterval(() => setPasado(Date.now() - inicio), 500)
    return () => window.clearInterval(reloj)
  }, [])

  return (
    <div className="vpr-ventana vpr-espera">
      <FaroPersonaje pensando animo="dudando" />
      <p>{textoDeEspera(pasado)}</p>
    </div>
  )
}

function Aviso({ icono: Icono, children }) {
  return (
    <div className="vpr-ventana vpr-sin-imagen">
      <Icono weight="duotone" aria-hidden="true" />
      {children}
    </div>
  )
}

function Ventana({ captura, zonas, onAmpliar }) {
  const lugar = useLocation()
  const { fase, foto, fallo, pedir } = captura
  if (fase === 'pidiendo') return <Espera />
  if (fase === 'fallo') {
    return (
      <Aviso icono={CameraSlash}>
        <p>{textoDeFallo(fallo)}</p>
        {fallo === 'sesion' ? (
          <Link className="vpr-boton" to={ingresoDesde(lugar)}>
            Ingresar
          </Link>
        ) : convieneRepetir(fallo) ? (
          <button type="button" className="vpr-boton" onClick={pedir}>
            Probar de nuevo
          </button>
        ) : null}
      </Aviso>
    )
  }
  if (!foto.imagen) {
    return (
      <Aviso icono={FileArrowDown}>
        <p>
          No muestra ninguna página: baja solo el archivo <strong>{foto.descarga}</strong>.
        </p>
      </Aviso>
    )
  }
  if (foto.vacia) {
    return (
      <Aviso icono={GlobeSimple}>
        <p>La página abre en blanco: no muestra nada.</p>
      </Aviso>
    )
  }
  return (
    <button type="button" className="vpr-ventana vpr-foto" aria-label="Ver la foto del sitio en grande" onClick={onAmpliar}>
      <span className="vpr-lienzo">
        <img src={foto.imagen} alt="" width={foto.ancho} height={foto.alto} />
        <Zonas zonas={zonas} />
      </span>
      <span className="vpr-lupa" aria-hidden="true">
        <MagnifyingGlassPlus weight="bold" />
      </span>
    </button>
  )
}

const ICONO_DE_FILA = { mal: Warning, bien: CheckCircle }

function Ficha({ filas }) {
  return (
    <dl className="vpr-ficha">
      {filas.map((fila) => {
        const Icono = ICONO_DE_FILA[fila.tono]
        return (
          <div key={fila.id} className={fila.tono ? `vpr-fila vpr-fila-${fila.tono}` : 'vpr-fila'}>
            <dt>{fila.rotulo}</dt>
            <dd>
              {Icono ? <Icono weight="fill" aria-hidden="true" /> : null}
              {fila.sitio ? <Host direccion={fila.valor} /> : <span>{fila.valor}</span>}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

function loQuePasa({ fase, fallo, aviso }) {
  if (fase === 'pidiendo') return 'Estamos sacándole una foto al sitio.'
  if (fase === 'lista') return `Ya está la foto del sitio. ${aviso}`.trim()
  return fase === 'fallo' && !SIN_SERVICIO.has(fallo) ? textoDeFallo(fallo) : ''
}

function SinCuenta({ resultado, donde, deUnMensaje }) {
  const tituloId = useId()
  const lugar = useLocation()
  const filas = deUnMensaje ? [] : fichaDelSitio(resultado)
  return (
    <section className="vpr vpr-sin-cuenta" aria-labelledby={tituloId}>
      <h3 id={tituloId} className="vpr-titulo">
        {deUnMensaje ? 'A dónde lleva el enlace' : 'Qué hay del otro lado'}
      </h3>
      {filas.length ? <Ficha filas={filas} /> : <Host direccion={donde} />}
      <p className="vpr-nota">
        <Link to={ingresoDesde(lugar)}>Entrá con tu cuenta</Link> y ves también una foto del sitio. La sacamos nosotros: tu
        aparato no entra.
      </p>
    </section>
  )
}

function VistaSitio({ captura, resultado, numeros }) {
  const tituloId = useId()
  const [grande, setGrande] = useState(false)
  const { fase, foto, fallo, aviso, direccion, pedir, sinCuenta } = captura
  const donde = foto?.url || resultado.destino || direccion
  const deUnMensaje = Boolean(resultado.contenido)

  if (sinCuenta) return <SinCuenta resultado={resultado} donde={donde} deUnMensaje={deUnMensaje} />

  if (fase === 'quieta') {
    return (
      <section className="vpr vpr-pedir" aria-labelledby={tituloId}>
        <div className="vpr-pedir-texto">
          <h3 id={tituloId} className="vpr-titulo">
            {deUnMensaje ? 'A dónde lleva el enlace' : '¿Cómo se ve el sitio?'}
          </h3>
          <Host direccion={donde} />
        </div>
        <button type="button" className="vpr-boton" onClick={pedir}>
          <Camera weight="duotone" aria-hidden="true" />
          Sacarle una foto
        </button>
        <p className="vpr-nota">La sacamos nosotros: tu aparato no entra al sitio.</p>
      </section>
    )
  }

  const sinServicio = fase === 'fallo' && SIN_SERVICIO.has(fallo)
  const filas = fichaDelSitio(resultado, foto)
  if (sinServicio && !filas.length) return null
  const zonas = zonasDeLaFoto(resultado, foto, numeros)

  return (
    <section className="vpr" aria-labelledby={tituloId}>
      <h3 id={tituloId} className="vpr-titulo">
        {sinServicio ? 'Qué hay del otro lado' : deUnMensaje ? 'Así se ve el sitio del enlace' : 'Así se ve el sitio'}
      </h3>
      <p className="visualmente-oculto" role="status">
        {loQuePasa(captura)}
      </p>
      <div className={sinServicio ? 'vpr-sitio vpr-sitio-sin-foto' : 'vpr-sitio'}>
        {sinServicio ? null : (
          <div className="vpr-celular">
            <p className="vpr-barra">
              <GlobeSimple weight="bold" aria-hidden="true" />
              <Host direccion={donde} />
            </p>
            <Ventana captura={captura} zonas={zonas} onAmpliar={() => setGrande(true)} />
          </div>
        )}
        <div className="vpr-datos">
          {aviso ? (
            <p className="vpr-aviso">
              <Warning weight="fill" aria-hidden="true" />
              {aviso}
            </p>
          ) : null}
          {filas.length ? <Ficha filas={filas} /> : null}
          {foto?.imagen ? <p className="vpr-nota">{ES_UNA_FOTO}</p> : null}
        </div>
      </div>
      {grande && foto?.imagen ? (
        <VisorGrande titulo={partesDelHost(donde).sub + partesDelHost(donde).dominio} nota={ES_UNA_FOTO} tono={resultado.nivel} onCerrar={() => setGrande(false)}>
          <span className="vpr-lienzo vpr-lienzo-grande">
            <img src={foto.imagen} alt={foto.titulo ? `Foto del sitio. El título dice: ${foto.titulo}` : 'Foto del sitio'} width={foto.ancho} height={foto.alto} />
            <Zonas zonas={zonas} />
          </span>
        </VisorGrande>
      ) : null}
    </section>
  )
}

export default VistaSitio
