import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { rutaEnApp } from '../lib/esAppNativa.js'
import { imprimir } from '../lib/imprimir.js'
import AvisoALaVista from '../components/AvisoALaVista.jsx'
import CabeceraPhishGuard from '../components/CabeceraPhishGuard.jsx'
import Logo from '../components/Logo.jsx'
import NoCargo from '../components/NoCargo.jsx'
import { cantidadCampanas, letraDelNombre, periodoDelInforme, resumenDelInforme } from '../lib/informe.js'
import { nombreEmpresa } from '../lib/formato.js'
import { areasConPorcentaje, fueraDelEquipo, historialCaidas, resumirEquipo } from '../lib/tableroEquipo.js'
import { MapaCalor, Protagonista, Recomendaciones, TablaPersonas } from '../components/AnalisisEquipo.jsx'
import { cifrasEquipo, deQuienesCayeron, evolucionCampanas, mapaDeCalor, recomendaciones } from '../lib/analisisEquipo.js'
import { ultimaCampana } from '../lib/resumenPhishguard.js'
import { useTablero } from '../lib/useTablero.js'
import './Panel.css'
import './Informe.css'

const CANAL_ETIQUETA = { email: 'Correo', whatsapp: 'WhatsApp', sms: 'SMS' }

function etiquetaCanal(canal) {
  return CANAL_ETIQUETA[canal] ?? canal ?? ''
}

function fechaHora(valor) {
  if (!valor) return 'Sin fecha'
  return new Date(valor).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function PortadaInforme({ organizacion, fecha, cifras, ultima, evolucion }) {
  return (
    <section className="inf-portada" aria-labelledby="inf-portada-org">
      <Logo className="inf-portada-barras" />
      <p className="inf-portada-marca">
        <Logo className="inf-portada-logo" />
        <span>SafeGuard</span>
        <span className="inf-portada-producto">PhishGuard</span>
      </p>
      <div className="inf-portada-titulo">
        <p className="inf-portada-tipo">Informe de simulaciones de phishing</p>
        <h2 id="inf-portada-org" style={{ '--inf-letra': `${letraDelNombre(organizacion)}px` }}>
          {organizacion}
        </h2>
        <p className="inf-portada-periodo">
          {periodoDelInforme(evolucion)} · {cantidadCampanas(evolucion)}
        </p>
      </div>
      <dl className="inf-portada-cifras">
        <div className="inf-portada-cifra-grande">
          <dt>tocó el enlace en la última campaña</dt>
          <dd>{ultima ? `${ultima.porcentaje} %` : '—'}</dd>
        </div>
        <div>
          <dt>personas recibieron al menos una simulación</dt>
          <dd>{cifras.evaluadas}</dd>
        </div>
        <div>
          <dt>de quienes cayeron terminó la explicación</dt>
          <dd>{deQuienesCayeron(cifras).explicacion}</dd>
        </div>
      </dl>
      <p className="inf-portada-resumen">{resumenDelInforme(evolucion)}</p>
      <p className="inf-portada-pie">
        Preparado el {fecha}. Es para la organización: sirve para acompañar al equipo, no para sancionar.
      </p>
    </section>
  )
}

function PanelInforme() {
  const { cargando, fallo, organizacion, empleados, eventos, campanas, reintentar } = useTablero()
  const [sinImpresion, setSinImpresion] = useState(false)

  const { porPersona, porArea } = useMemo(
    () => resumirEquipo(empleados, eventos, campanas),
    [empleados, eventos, campanas],
  )

  const historial = useMemo(
    () => historialCaidas(empleados, eventos, campanas),
    [empleados, eventos, campanas],
  )

  const fecha = new Date().toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const cifras = cifrasEquipo(porPersona)
  const areas = areasConPorcentaje(porArea)
  const evolucion = evolucionCampanas(campanas, eventos)
  const ultima = ultimaCampana({ campanas, eventos })
  const consejos = recomendaciones({ areas, porPersona, evolucion })
  const mapa = mapaDeCalor({ areas, empleados, eventos, campanas })
  const sinEquipo = porPersona.length === 0
  const sinResultados = cifras.evaluadas === 0

  if (cargando) return <p className="panel-estado">Armando el informe…</p>
  if (fallo) return <NoCargo titulo="No pudimos armar el informe" alReintentar={reintentar} />

  if (!organizacion) {
    return (
      <div className="panel panel-empresas">
        <CabeceraPhishGuard seccion="Informe" titulo="Informe" texto="Esta cuenta todavía no tiene PhishGuard. SafeLink sigue disponible." />
        <p className="panel-vacio">
          PhishGuard empieza con un piloto gratis. <Link to="/piloto">Pedí un piloto</Link>.
        </p>
      </div>
    )
  }

  return (
    <div className="panel panel-empresas informe">
      <CabeceraPhishGuard
        seccion={`Informe · ${fecha}`}
        titulo={`Informe de ${nombreEmpresa(organizacion.nombre_empresa)}`}
        texto="Quién tocó el enlace, quién terminó la explicación y quién mejoró. Es para la empresa o la escuela. No es una sanción."
      >
        <div className="panel-acciones pgc-acciones informe-no-imprimir">
          <button type="button" className="pgc-boton" onClick={() => setSinImpresion(!imprimir())}>
            Guardar o imprimir
          </button>
          <Link className="pgc-boton-sec" to={rutaEnApp('/panel/tablero')}>
            Ver el tablero
          </Link>
        </div>
        {sinImpresion ? (
          <AvisoALaVista className="panel-aviso pgc-nota">
            Desde la app todavía no se puede imprimir. Entrá con tu cuenta a safeguard-ar.vercel.app en una compu y ahí lo
            guardás en PDF o lo imprimís.
          </AvisoALaVista>
        ) : null}
      </CabeceraPhishGuard>

      {sinEquipo || sinResultados ? (
        <section className="panel-seccion tablero-vacio">
          {sinEquipo ? (
            <>
              <p>Todavía no cargaste a nadie.</p>
              <p>Cargá al equipo y armá una campaña para tener un informe.</p>
              <Link className="panel-boton" to={rutaEnApp('/panel/empresa')}>
                Cargar personas
              </Link>
            </>
          ) : (
            <>
              <p>Todavía no hay campañas con resultados.</p>
              <p>Cuando alguien reciba la simulación, el informe muestra qué pasó.</p>
              <Link className="panel-boton" to={rutaEnApp('/panel/campanas')}>
                Armar una campaña
              </Link>
            </>
          )}
        </section>
      ) : (
        <>
          <PortadaInforme
            organizacion={nombreEmpresa(organizacion.nombre_empresa)}
            fecha={fecha}
            cifras={cifras}
            ultima={ultima}
            evolucion={evolucion}
          />
          <div className="ae-bloque inf-cuerpo">
            <Protagonista ultima={ultima} cifras={cifras} animar={false} />
            <Recomendaciones lista={consejos} />
            <div className="inf-larga">
              <MapaCalor mapa={mapa} />
            </div>
            <div className="inf-larga">
              <TablaPersonas porPersona={porPersona} fuera={fueraDelEquipo(empleados, eventos)} conFiltros={false} />
            </div>
          </div>

          {historial.length > 0 && (
            <div className="inf-larga">
              <section className="panel-seccion">
                <h2>Cada vez que alguien cayó</h2>
                <p className="panel-lead">
                  Fecha, persona y campaña de cada vez que alguien tocó el enlace o cargó datos.
                  De lo más reciente a lo más viejo.
                </p>
                <div className="tabla-wrap" role="region" aria-label="Cada vez que alguien cayó" tabIndex={0}>
                  <table className="tabla-equipo tabla-personas">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Nombre</th>
                        <th>Área</th>
                        <th>Campaña</th>
                        <th>Canal</th>
                        <th>Qué hizo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historial.map((caida) => (
                        <tr key={caida.id}>
                          <td>{fechaHora(caida.fecha)}</td>
                          <td>{caida.nombre}</td>
                          <td>{caida.area}</td>
                          <td>
                            {caida.campana}
                            {caida.refuerzo ? ' · refuerzo' : ''}
                          </td>
                          <td>{etiquetaCanal(caida.canal)}</td>
                          <td>{caida.accion}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </>
      )}

      <p className="informe-cierre">
        Quien administra ve los nombres para saber a quién acompañar. No se publica ni se
        usa para sancionar.
      </p>
    </div>
  )
}

export default PanelInforme
