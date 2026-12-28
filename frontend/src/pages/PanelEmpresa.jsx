import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router'
import AvisoALaVista from '../components/AvisoALaVista.jsx'
import CabeceraPhishGuard from '../components/CabeceraPhishGuard.jsx'
import { Chip } from '../components/ChipEstado.jsx'
import Confirmar from '../components/Confirmar.jsx'
import NoCargo from '../components/NoCargo.jsx'
import { analizarCsv, decodificarCsv, leerXlsx, LIMITE_BYTES, personaManual, reporteErrores } from '../lib/csvPersonas.js'
import { estadosDe, etiquetaEstado } from '../lib/estados.js'
import { nombreEmpresa } from '../lib/formato.js'
import FormEmpresa from '../components/FormEmpresa.jsx'
import { empresaDesdeOrganizacion, mismosDatos, TIPOS_ORGANIZACION, validarEmpresa } from '../lib/datosEmpresa.js'
import { botonDeLote, pendientesElegidas, textoSinPersonas } from '../lib/aprobarPersonas.js'
import { alternarGrupo } from '../lib/armarCampana.js'
import { coincideBusqueda } from '../lib/buscarTexto.js'
import { aprobadosDe, aprobadoUnoPorUno, pedidoDeAprobacion } from '../lib/correosAprobados.js'
import { cargarEmpresaGuardada } from '../lib/empresaGuardada.js'
import { esAppNativa } from '../lib/esAppNativa.js'
import { AVISO_AL_GUARDAR, guardarArchivo } from '../lib/guardarArchivo.js'
import { asomar, mostrarEntero } from '../lib/irAlLugar.js'
import { enPartes, leerTodo } from '../lib/leerTodo.js'
import { mensajeDeError, SIN_CONEXION } from '../lib/mensajeDeError.js'
import { accionDelPlan, estadoDelPlan, vigenciaDelPlan } from '../lib/planPhishguard.js'
import { estadoPlan, formatoUsd, MINIMO_USD, puedeActivar } from '../lib/precioPhishguard.js'
import { supabase } from '../lib/supabase.js'
import { useMembresia } from '../lib/useMembresia.js'
import { useSesion } from '../lib/useSesion.js'
import { iniciales } from '../lib/analisisEquipo.js'
import { lugaresDelPlan, titularDelPlan } from '../lib/lugaresPlan.js'
import { areasOrdenadas, tonoDeArea } from '../lib/tonoArea.js'
import './Panel.css'
import './Empresa.css'

const LUGAR_PARA_LA_LISTA = 160

const PLANILLAS = '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

function mensajeLleno(plan) {
  return `Llegaste al límite de tu plan: ${plan.limite} personas activas (${plan.contratados} contratadas más el 10 %). Ampliá el plan para sumar más.`
}

function PlanContratado({ plan, vigencia }) {
  const estado = estadoDelPlan(vigencia)
  const accion = accionDelPlan(vigencia, plan)
  const cubre = `${plan.contratados} ${plan.contratados === 1 ? 'persona' : 'personas'}`
  const clase = plan.lleno ? 'panel-plan panel-plan-lleno' : plan.excede ? 'panel-plan panel-plan-excede' : 'panel-plan'
  const lugares = lugaresDelPlan(plan)
  const titular = titularDelPlan(plan)

  return (
    <section className={`${clase} te-plan`} aria-labelledby="panel-plan-titulo">
      <div className="te-plan-texto">
        <div className="te-plan-titulo">
          <h2 id="panel-plan-titulo">Tu plan</h2>
          {estado ? (
            <Chip tono={estado.tono} icono={estado.icono}>
              {estado.rotulo}
            </Chip>
          ) : null}
        </div>
        <p className="te-plan-numero">
          <strong>{titular.numero}</strong> {titular.texto}
        </p>
        {estado ? <p className="te-plan-vigencia">{estado.texto}</p> : null}
        <p className="te-plan-detalle">
          {vigencia?.piloto ? (
            <>
              El piloto cubre <strong>{cubre}</strong>. Si después seguís, un mes para esa cantidad cuesta{' '}
              {formatoUsd(plan.precio.totalUsd)}.
            </>
          ) : (
            <>
              PhishGuard para <strong>{cubre}</strong>
              {plan.porDefecto ? `, el mínimo de ${formatoUsd(MINIMO_USD)} por mes` : `, ${formatoUsd(plan.precio.totalUsd)} por mes`}.
            </>
          )}
          {' '}Podés tener hasta <strong>{plan.limite} activas</strong> (lo contratado más un 10 %).
        </p>
        {plan.lleno ? (
          <p className="panel-plan-aviso" role="status">
            Llegaste al límite. Para activar a alguien más, ampliá el plan.
          </p>
        ) : plan.excede ? (
          <p className="panel-plan-aviso" role="status">
            Estás usando el margen del 10 %. Ampliá el plan a {plan.sugerido} personas para cubrirlas a todas.
          </p>
        ) : null}
        <Link className={accion.principal ? 'panel-plan-accion' : 'panel-boton panel-boton-borde te-plan-boton'} to={accion.to}>
          {accion.texto}
        </Link>
      </div>
      <div className="te-plan-lugares">
        <div
          className="te-lugares"
          role="img"
          aria-label={`${plan.activos} de ${plan.limite} lugares ocupados, contando el margen del 10 %`}
        >
          {lugares.puntos.map((punto, indice) => (
            <span
              key={indice}
              className={['te-lugar', punto.ocupado && 'te-lugar-ocupado', punto.margen && 'te-lugar-margen'].filter(Boolean).join(' ')}
              style={{ '--i': Math.min(indice, 60) }}
            />
          ))}
        </div>
        <ul className="te-plan-leyenda">
          <li>
            <span className="te-lugar te-lugar-ocupado" aria-hidden="true" />
            Ocupados <strong>{lugares.ocupados}</strong>
          </li>
          <li>
            <span className="te-lugar" aria-hidden="true" />
            Libres <strong>{lugares.libres}</strong>
          </li>
          <li>
            <span className="te-lugar te-lugar-margen" aria-hidden="true" />
            Margen del 10 % <strong>{lugares.margenUsado > 0 ? `${lugares.margenUsado} de ${lugares.margen}` : lugares.margen}</strong>
          </li>
        </ul>
        {lugares.porPunto > 1 ? <p className="te-plan-escala">Cada círculo son {lugares.porPunto} personas.</p> : null}
      </div>
    </section>
  )
}

function DatosEmpresa({ correo, puedeEditar, alGuardar }) {
  const [valor, setValor] = useState(null)
  const [guardados, setGuardados] = useState(null)
  const [incompleta, setIncompleta] = useState(false)
  const [abierta, setAbierta] = useState(false)
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [falla, setFalla] = useState(null)
  const [noCargo, setNoCargo] = useState(false)
  const [intento, setIntento] = useState(0)
  const formulario = useRef(null)

  useEffect(() => {
    let activo = true
    cargarEmpresaGuardada().then(({ organizacion, areas, error }) => {
      if (!activo) return
      setNoCargo(Boolean(error))
      if (error) return
      const form = empresaDesdeOrganizacion(organizacion, areas, correo)
      setValor(form)
      setGuardados(form)
      const falta = !organizacion?.tipo_organizacion || !form.nombre_empresa
      setIncompleta(falta)
      setAbierta(falta && puedeEditar)
      alGuardar(form, false)
    })
    return () => {
      activo = false
    }
  }, [correo, puedeEditar, alGuardar, intento])

  async function guardar(evento) {
    evento.preventDefault()
    setAviso(null)
    setFalla(null)
    const revision = validarEmpresa(valor)
    flushSync(() => {
      setErrores(revision.errores)
      setFalla(revision.valido ? null : 'Revisá los datos marcados en rojo.')
    })
    if (!revision.valido) {
      formulario.current.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    setGuardando(true)
    const { error } = await supabase.rpc('phishguard_guardar_empresa', { p_datos: revision.datos })
    setGuardando(false)
    if (error) {
      setFalla(mensajeDeError(error, `No se pudieron guardar los datos. ${SIN_CONEXION}`))
      return
    }
    setGuardados(valor)
    setIncompleta(false)
    setAbierta(false)
    setAviso('Guardamos los datos de la empresa.')
    alGuardar(valor, true)
  }

  function editar() {
    setAviso(null)
    setAbierta(true)
  }

  if (!valor && noCargo) {
    return (
      <section className="panel-seccion panel-datos-empresa">
        <h2>Datos de la empresa</h2>
        <p className="panel-error" role="alert">No pudimos leer los datos de tu empresa. {SIN_CONEXION}</p>
        <button type="button" className="panel-boton-borde" onClick={() => setIntento((previo) => previo + 1)}>
          Probar de nuevo
        </button>
      </section>
    )
  }

  if (!valor) return null

  const tipo = TIPOS_ORGANIZACION.find(([clave]) => clave === guardados.tipo_organizacion)?.[1]

  return (
    <section className="panel-seccion panel-datos-empresa">
      {!incompleta && !abierta ? (
        <div className="te-resumen">
          <div className="te-resumen-cabeza">
            <h2>Datos de la empresa</h2>
            {puedeEditar ? (
              <button type="button" className="te-link" onClick={editar}>
                Editar
              </button>
            ) : null}
          </div>
          <dl>
            <div>
              <dt>Tipo</dt>
              <dd>{tipo || '—'}</dd>
            </div>
            <div>
              <dt>CUIT</dt>
              <dd>{guardados.cuit || '—'}</dd>
            </div>
            <div>
              <dt>Responsable</dt>
              <dd>{[guardados.contacto_nombre, guardados.contacto_cargo].filter(Boolean).join(' · ') || '—'}</dd>
            </div>
            <div>
              <dt>Áreas</dt>
              <dd>{guardados.areas || '—'}</dd>
            </div>
          </dl>
          {aviso ? (
            <AvisoALaVista className="panel-ok">{aviso}</AvisoALaVista>
          ) : !mismosDatos(valor, guardados) ? (
            <AvisoALaVista className="panel-aviso">Lo que cambiaste no se guardó. Tocá «Editar» para seguir.</AvisoALaVista>
          ) : null}
        </div>
      ) : null}
      <div hidden={!incompleta && !abierta}>
      {incompleta && (
        <p className="panel-aviso" role="status">
          Faltan los datos de tu empresa. Completalos para que el informe y las
          simulaciones salgan con el nombre correcto.
        </p>
      )}
      <details open={abierta} onToggle={(evento) => setAbierta(evento.currentTarget.open)}>
        <summary>
          <h2>Datos de la empresa</h2>
        </summary>
        {puedeEditar ? (
          <form ref={formulario} onSubmit={guardar} noValidate>
            <FormEmpresa valor={valor} onCambiar={setValor} errores={errores} titulo="Empresa y responsable" />
            <div className="panel-datos-acciones">
              <button type="submit" className="panel-boton" disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar los datos'}
              </button>
              {falla && <AvisoALaVista className="panel-error" role="alert">{falla}</AvisoALaVista>}
            </div>
          </form>
        ) : (
          <p className="panel-vacio">Solo un administrador de la empresa puede cambiar estos datos.</p>
        )}
      </details>
      </div>
    </section>
  )
}

async function cargar() {
  const { data: orgs, error: falloOrg } = await supabase
    .from('organizaciones')
    .select('*')
    .limit(1)

  if (falloOrg) return { fallo: true, organizacion: null, empleados: [] }

  const org = orgs?.[0] ?? null
  if (!org) return { fallo: false, organizacion: null, empleados: [] }

  const { data: personas, error: falloEmp } = await leerTodo((desde, hasta) =>
    supabase
      .from('empleados')
      .select('id, nombre, email, departamento, estado, origen')
      .order('creado_en', { ascending: false })
      .order('id')
      .range(desde, hasta),
  )

  return { fallo: Boolean(falloEmp), organizacion: org, empleados: personas ?? [] }
}

function esAdministrador(rol) {
  return typeof rol === 'string' && rol.toLowerCase().startsWith('admin')
}

const ORIGENES = [
  ['manual', 'Manual'],
  ['csv', 'Importación'],
  ['link', 'Link'],
]

function etiqueta(opciones, valor) {
  return opciones.find(([clave]) => clave === valor)?.[1] ?? valor
}

function claseEstado(estado) {
  if (estado === 'activo') return 'persona-badge persona-badge-activo'
  if (estado === 'rechazado') return 'persona-badge persona-badge-rechazado'
  if (estado === 'pendiente_aprobacion') return 'persona-badge persona-badge-aprobacion'
  if (estado === 'pendiente_verificacion') return 'persona-badge persona-badge-verificacion'
  if (estado === 'inactivo') return 'persona-badge persona-badge-inactivo'
  return 'persona-badge'
}

function HojaDibujada() {
  return (
    <span className="te-hoja" aria-hidden="true">
      <span className="te-hoja-fila te-hoja-cabeza">
        <i>nombre</i>
        <i>correo</i>
        <i>area</i>
      </span>
      {[0, 1, 2].map((fila) => (
        <span key={fila} className="te-hoja-fila">
          <i />
          <i />
          <i />
        </span>
      ))}
    </span>
  )
}

function CorreosAprobados({ aprobados, quien }) {
  if (!aprobados) return null
  const pedido = pedidoDeAprobacion(quien)
  return aprobados.dominios.length > 0 ? (
    <p className="te-ayuda">
      Podés sumar correos de <strong>{aprobados.dominios.join(' y ')}</strong>. ¿Alguien usa otro?{' '}
      <a className="te-enlace" href={pedido}>Escribinos</a> y lo aprobamos.
    </p>
  ) : (
    <p className="panel-aviso">
      Solo se suman correos que aprobamos, para que ninguna simulación le llegue a alguien de afuera.{' '}
      <a className="te-enlace" href={pedido}>Escribinos</a> el dominio de tu empresa, lo que va después de la arroba, o las direcciones
      de quienes usan un correo personal.
    </p>
  )
}

function ImportarCsv({ empleados, aprobados, quien, alTerminar, plan }) {
  const archivoRef = useRef(null)
  const vistaRef = useRef(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [leyendo, setLeyendo] = useState(false)
  const [importando, setImportando] = useState(false)
  const [error, setError] = useState(null)
  const [vista, setVista] = useState(null)
  const [autoriza, setAutoriza] = useState(false)
  const [creaAreas, setCreaAreas] = useState(false)
  const [resultado, setResultado] = useState(null)
  const [reporte, setReporte] = useState(null)

  useEffect(() => {
    if (vista) mostrarEntero(vistaRef.current, window)
  }, [vista])

  async function bajarReporte() {
    setReporte(
      await guardarArchivo({
        nombre: 'errores-importacion.csv',
        texto: reporteErrores(vista.filas),
        tipo: 'text/csv;charset=utf-8',
      }),
    )
  }

  async function leerArchivo(archivo) {
    setError(null)
    setResultado(null)
    setReporte(null)
    setAutoriza(false)
    setCreaAreas(false)
    if (!archivo) return
    const nombre = archivo.name.toLowerCase()
    const extension = nombre.endsWith('.xlsx') ? 'xlsx' : nombre.endsWith('.csv') ? 'csv' : ''
    if (!extension) {
      setVista(null)
      setError('Formato no soportado. Guardá tu archivo como .xlsx o .csv.')
      return
    }
    if (archivo.size > LIMITE_BYTES) {
      setVista(null)
      setError('El archivo pesa más de 2 MB. Achicalo o partilo.')
      return
    }

    setLeyendo(true)
    try {
      const opciones = {
        correos: empleados.map((persona) => persona.email),
        areas: empleados.map((persona) => persona.departamento),
        aprobados,
      }
      let analisis
      if (extension === 'xlsx') {
        analisis = await leerXlsx(archivo, opciones)
      } else {
        const decodificado = decodificarCsv(await archivo.arrayBuffer())
        if (decodificado.error) {
          setVista(null)
          setError(decodificado.error)
          return
        }
        analisis = analizarCsv(decodificado.texto, opciones)
      }
      if (analisis.error) {
        setVista(null)
        setError(analisis.error)
        return
      }
      setVista(analisis)
    } catch {
      setVista(null)
      setError(extension === 'xlsx'
        ? 'No pudimos leer el archivo. Verificá que no tenga contraseña y que no esté dañado.'
        : 'No pudimos leer el archivo.')
    } finally {
      setLeyendo(false)
      if (archivoRef.current) archivoRef.current.value = ''
    }
  }

  async function confirmar() {
    if (!vista || !autoriza || importando) return
    if (vista.areasNuevas.length > 0 && !creaAreas) return
    if (vista.validas.length === 0) return

    setImportando(true)
    setError(null)
    const { data, error: fallo } = await supabase.rpc('phishguard_importar_empleados', {
      p_filas: vista.validas.map((fila) => ({
        nombre: fila.nombre,
        correo: fila.correo,
        area: fila.area,
      })),
    })
    setImportando(false)
    if (fallo) {
      setError(mensajeDeError(fallo, `No se pudo importar el archivo. ${SIN_CONEXION}`))
      return
    }
    setResultado({
      cargadas: data?.cargadas ?? 0,
      omitidas: data?.omitidas ?? 0,
      errores: data?.errores ?? 0,
      sinLugar: data?.sin_lugar ?? 0,
      sinAprobar: data?.sin_aprobar ?? 0,
    })
    setVista(null)
    await alTerminar()
  }

  const primeras = vista?.filas.slice(0, 8) ?? []
  const puedeConfirmar = Boolean(
    vista && autoriza && vista.validas.length > 0 && (vista.areasNuevas.length === 0 || creaAreas) && !importando,
  )

  return (
    <div className="csv-panel">
      <div
        className={arrastrando ? 'csv-zona te-soltar csv-zona-activa' : 'csv-zona te-soltar'}
        onDragOver={(evento) => {
          evento.preventDefault()
          setArrastrando(true)
        }}
        onDragLeave={(evento) => {
          if (!evento.currentTarget.contains(evento.relatedTarget)) setArrastrando(false)
        }}
        onDrop={(evento) => {
          evento.preventDefault()
          setArrastrando(false)
          leerArchivo(evento.dataTransfer.files?.[0])
        }}
      >
        <HojaDibujada />
        <p className="te-soltar-titulo">
          {leyendo ? 'Leyendo la planilla…' : arrastrando ? 'Soltala para leerla' : 'Soltá tu planilla acá'}
        </p>
        <p className="te-soltar-ayuda">
          Excel (.xlsx) o CSV con las columnas nombre, correo y area. El área es opcional. Hasta 1000 filas y 2 MB.
        </p>
        <button type="button" className="panel-boton" onClick={() => archivoRef.current?.click()} disabled={leyendo || importando}>
          Elegir el archivo
        </button>
        <p className="te-soltar-plantillas">
          ¿No tenés una? Bajá la plantilla en{' '}
          <a href="/plantilla-importacion.xlsx" download="plantilla-importacion.xlsx">
            Excel
          </a>{' '}
          o en{' '}
          <a href="/plantilla-personas.csv" download="plantilla-personas.csv">
            CSV
          </a>
          .
        </p>
        <input
          ref={archivoRef}
          className="csv-input"
          type="file"
          tabIndex={-1}
          aria-hidden="true"
          accept={esAppNativa() ? undefined : PLANILLAS}
          onChange={(evento) => leerArchivo(evento.target.files?.[0])}
        />
      </div>

      {error && <AvisoALaVista className="panel-error" role="alert">{error}</AvisoALaVista>}
      {leyendo && <p className="panel-estado" aria-live="polite">Leyendo el archivo…</p>}

      {vista && (
        <div ref={vistaRef} className="csv-vista a-la-vista" aria-live="polite">
          {vista.masHojas && (
            <p className="panel-aviso">Se leyó la hoja '{vista.hoja}'.</p>
          )}
          <p className="csv-resumen">
            {vista.validas.length} {vista.validas.length === 1 ? 'válida' : 'válidas'}
            {' · '}
            {vista.duplicadas} {vista.duplicadas === 1 ? 'duplicada' : 'duplicadas'}
            {' · '}
            {vista.invalidas.length} {vista.invalidas.length === 1 ? 'inválida' : 'inválidas'}
          </p>
          {vista.sinAprobar.length > 0 && (
            <p className="panel-aviso">
              {vista.sinAprobar.length === 1
                ? '1 correo no es de un dominio aprobado y no se va a cargar.'
                : `${vista.sinAprobar.length} correos no son de un dominio aprobado y no se van a cargar.`}{' '}
              Si trabajan con ustedes,{' '}
              <a className="te-enlace" href={pedidoDeAprobacion(quien, vista.sinAprobar)}>escribinos</a> y los aprobamos.
            </p>
          )}
          {vista.filas.length === 0 ? (
            <p className="panel-vacio">El archivo no tiene personas.</p>
          ) : (
            <div className="csv-tabla-wrap" role="region" aria-label="Primeras filas del archivo" tabIndex={0}>
              <table className="csv-tabla">
                <caption>Primeras filas del archivo</caption>
                <thead>
                  <tr>
                    <th>Fila</th>
                    <th>Nombre</th>
                    <th>Correo</th>
                    <th>Área</th>
                    <th>Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {primeras.map((fila) => (
                    <tr key={fila.fila}>
                      <td>{fila.fila}</td>
                      <td>{fila.nombre || '—'}</td>
                      <td>{fila.correo || '—'}</td>
                      <td>{fila.area}</td>
                      <td>{fila.motivo || 'Lista para cargar'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {vista.filas.length > primeras.length && (
            <p className="csv-ayuda">Mostrando {primeras.length} de {vista.filas.length} filas.</p>
          )}
          {(vista.invalidas.length > 0 || vista.duplicadas > 0) && (
            <button type="button" className="panel-boton-borde" onClick={bajarReporte}>
              Descargar reporte de errores
            </button>
          )}
          {AVISO_AL_GUARDAR[reporte] ? (
            <AvisoALaVista className={reporte === 'fallo' ? 'panel-error' : 'panel-aviso'} role={null}>
              {AVISO_AL_GUARDAR[reporte]}
            </AvisoALaVista>
          ) : null}
          {vista.areasNuevas.length > 0 && (
            <label className="csv-check">
              <input type="checkbox" checked={creaAreas} onChange={(evento) => setCreaAreas(evento.target.checked)} />
              <span>Crear estas áreas nuevas: {vista.areasNuevas.join(', ')}.</span>
            </label>
          )}
          {vista.validas.length === 0 ? (
            <p className="panel-vacio">No hay personas nuevas para cargar.</p>
          ) : (
            <>
              <label className="csv-check">
                <input type="checkbox" checked={autoriza} onChange={(evento) => setAutoriza(evento.target.checked)} />
                <span>Confirmo que tengo autorización de mi empresa para incluir a estas personas en el programa de concientización.</span>
              </label>
              {plan && !puedeActivar(plan, vista.validas.length) && (
                <p className="panel-aviso" role="status">
                  {plan.lugares === 0
                    ? 'Tu plan no tiene lugares libres: no se va a cargar nadie hasta que lo amplíes.'
                    : `Tu plan tiene ${plan.lugares} ${plan.lugares === 1 ? 'lugar libre' : 'lugares libres'}. ${plan.lugares === 1 ? 'Se carga la primera persona' : `Se cargan las primeras ${plan.lugares}`} y el resto queda afuera hasta que amplíes el plan.`}
                </p>
              )}
              <button type="button" className="panel-boton" disabled={!puedeConfirmar} onClick={confirmar}>
                {importando ? 'Cargando las personas…' : `Cargar ${vista.validas.length} ${vista.validas.length === 1 ? 'persona' : 'personas'}`}
              </button>
            </>
          )}
        </div>
      )}

      {importando && !vista && <p className="panel-estado" aria-live="polite">Cargando las personas…</p>}
      {resultado && (
        <AvisoALaVista className="panel-aviso">
          {[
            `Cargadas: ${resultado.cargadas}. Omitidas por duplicado: ${resultado.omitidas}. Con error: ${resultado.errores}.`,
            resultado.sinLugar > 0 && `Sin lugar en el plan: ${resultado.sinLugar}.`,
            resultado.sinAprobar > 0 && `Con un dominio sin aprobar: ${resultado.sinAprobar}.`,
          ]
            .filter(Boolean)
            .join(' ')}
        </AvisoALaVista>
      )}
    </div>
  )
}

function PanelEmpresa() {
  const { sesion } = useSesion()
  const { rol, cargando: cargandoMembresia } = useMembresia()
  const [organizacion, setOrganizacion] = useState(null)
  const [empleados, setEmpleados] = useState([])
  const [cargando, setCargando] = useState(true)
  const [noCargo, setNoCargo] = useState(false)
  const [intento, setIntento] = useState(0)
  const [error, setError] = useState(null)
  const [sumada, setSumada] = useState('')
  const [errorLista, setErrorLista] = useState(null)
  const [agregando, setAgregando] = useState(false)
  const [porQuitar, setPorQuitar] = useState(null)
  const [quitando, setQuitando] = useState(false)
  const [errorQuitar, setErrorQuitar] = useState(null)
  const plan = useMemo(
    () => (organizacion ? estadoPlan(organizacion.usuarios_contratados, empleados) : null),
    [organizacion, empleados],
  )
  const aprobados = useMemo(() => aprobadosDe(organizacion), [organizacion])
  const quien = { empresa: nombreEmpresa(organizacion?.nombre_empresa), cuenta: sesion?.user?.email ?? '' }

  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [area, setArea] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroOrigen, setFiltroOrigen] = useState('todos')
  const [areaElegida, setFiltroArea] = useState('todas')
  const [elegidos, setElegidos] = useState([])
  const [resolviendo, setResolviendo] = useState([])
  const [avisoLista, setAvisoLista] = useState(null)
  const [areasEmpresa, setAreasEmpresa] = useState([])
  const [modoAgregar, setModoAgregar] = useState('una')
  const [busqueda, setBusqueda] = useState('')
  const sumar = useRef(null)
  const lista = useRef(null)
  const filtros = `${filtroEstado}·${filtroOrigen}·${areaElegida}`
  const filtrosVistos = useRef(filtros)

  useEffect(() => {
    if (filtrosVistos.current === filtros) return
    filtrosVistos.current = filtros
    if (lista.current) asomar(lista.current, LUGAR_PARA_LA_LISTA, window)
  }, [filtros])

  const alGuardarEmpresa = useCallback((form, guardado) => {
    setAreasEmpresa(form.areas.split(',').map((item) => item.trim()).filter(Boolean))
    if (guardado) {
      setOrganizacion((previa) => (previa ? { ...previa, nombre_empresa: form.nombre_empresa } : previa))
    }
  }, [])

  useEffect(() => {
    let activo = true
    cargar().then((estado) => {
      if (!activo) return
      setNoCargo(estado.fallo)
      if (!estado.fallo) {
        setOrganizacion(estado.organizacion)
        setEmpleados(estado.empleados)
      }
      setCargando(false)
    })
    return () => {
      activo = false
    }
  }, [intento])

  async function agregarEmpleado(evento) {
    evento.preventDefault()
    if (agregando) return
    setError(null)
    setSumada('')
    if (plan?.lleno) {
      setError(mensajeLleno(plan))
      return
    }
    const revision = personaManual({ nombre, correo, area }, { empleados, areas: areasEmpresa, aprobados })
    if (revision.error) {
      setError(revision.error)
      return
    }

    setAgregando(true)
    const { data, error: fallo } = await supabase
      .from('empleados')
      .insert({ organizacion_id: organizacion.id, ...revision.persona })
      .select('id, nombre, email, departamento, estado, origen')
      .single()
    setAgregando(false)

    if (fallo) {
      setError(
        fallo.code === '23505'
          ? 'Ese correo ya está cargado en tu empresa.'
          : mensajeDeError(fallo, `No se pudo agregar. ${SIN_CONEXION}`),
      )
      return
    }

    setEmpleados((previo) => [data, ...previo])
    setSumada(revision.persona.nombre)
    setNombre('')
    setCorreo('')
    setArea('')
  }

  async function quitarEmpleado() {
    const { id } = porQuitar
    setQuitando(true)
    setErrorQuitar(null)
    const { error: fallo } = await supabase.from('empleados').delete().eq('id', id)
    setQuitando(false)
    if (fallo) {
      setErrorQuitar(mensajeDeError(fallo, `No se pudo quitar. ${SIN_CONEXION}`))
      return
    }
    setPorQuitar(null)
    setEmpleados((previo) => previo.filter((e) => e.id !== id))
    setElegidos((previo) => previo.filter((item) => item !== id))
  }

  const areas = useMemo(() => {
    const nombres = empleados.map((persona) => persona.departamento || 'General')
    return [...new Set(nombres)].sort((a, b) => a.localeCompare(b, 'es'))
  }, [empleados])
  const areasTono = useMemo(() => areasOrdenadas(empleados), [empleados])
  const filtroArea = areas.includes(areaElegida) ? areaElegida : 'todas'

  const pendientes = empleados.filter((persona) => persona.estado === 'pendiente_aprobacion')
  const vistaPendientes = filtroEstado === 'pendiente_aprobacion' && filtroOrigen === 'todos' && filtroArea === 'todas'
  const visibles = empleados.filter((persona) => {
    if (filtroEstado !== 'todos' && persona.estado !== filtroEstado) return false
    if (filtroOrigen !== 'todos' && (persona.origen || 'manual') !== filtroOrigen) return false
    if (filtroArea !== 'todas' && (persona.departamento || 'General') !== filtroArea) return false
    return coincideBusqueda([persona.nombre, persona.email], busqueda)
  })
  const pendientesVisibles = visibles.filter((persona) => persona.estado === 'pendiente_aprobacion')
  const enElLote = pendientesElegidas(visibles, elegidos)
  const todasElegidas = pendientesVisibles.length > 0 && enElLote.length === pendientesVisibles.length

  function cambiarModo(modo) {
    flushSync(() => setModoAgregar(modo))
    mostrarEntero(sumar.current, window)
  }

  function verPendientes() {
    setElegidos([])
    if (vistaPendientes) {
      setFiltroEstado('todos')
      return
    }
    setFiltroEstado('pendiente_aprobacion')
    setFiltroOrigen('todos')
    setFiltroArea('todas')
    setBusqueda('')
  }

  function alternarElegido(id) {
    setElegidos((previo) => (previo.includes(id) ? previo.filter((item) => item !== id) : [...previo, id]))
  }

  function alternarTodas() {
    setElegidos(alternarGrupo(pendientesVisibles.map((persona) => persona.id), elegidos))
  }

  async function cambiarEstado(ids, estado) {
    if (!ids.length || resolviendo.length) return
    setErrorLista(null)
    setAvisoLista(null)
    if (estado === 'activo' && plan) {
      const nuevas = empleados.filter((persona) => ids.includes(persona.id) && persona.estado !== 'activo').length
      if (!puedeActivar(plan, nuevas)) {
        setErrorLista(
          plan.lugares === 0
            ? mensajeLleno(plan)
            : `Elegiste ${nuevas} personas y tu plan tiene ${plan.lugares} ${plan.lugares === 1 ? 'lugar libre' : 'lugares libres'}. Aprobá menos o ampliá el plan.`,
        )
        return
      }
    }
    setResolviendo(ids)
    const cambiados = new Set()
    let fallo = null
    for (const parte of enPartes(ids)) {
      const respuesta = await supabase.from('empleados').update({ estado }).in('id', parte).select('id, estado')
      if (respuesta.error) {
        fallo = respuesta.error
        break
      }
      for (const fila of respuesta.data ?? []) cambiados.add(fila.id)
    }
    setResolviendo([])
    if (fallo) setErrorLista(mensajeDeError(fallo, `No se pudo cambiar el estado. ${SIN_CONEXION}`))
    if (cambiados.size === 0) {
      if (!fallo) setErrorLista('No se pudo cambiar el estado. Solo un administrador de la empresa puede hacerlo.')
      return
    }
    setEmpleados((previo) => previo.map((persona) => (
      cambiados.has(persona.id) ? { ...persona, estado } : persona
    )))
    setElegidos((previo) => previo.filter((id) => !cambiados.has(id)))
    const verbo = estado === 'activo' ? 'Aprobadas' : 'Rechazadas'
    setAvisoLista(`${verbo}: ${cambiados.size}.`)
  }

  if (cargando) return <p className="panel-estado">Cargando tu empresa…</p>

  if (noCargo) {
    return (
      <NoCargo
        titulo="No pudimos cargar tu empresa"
        alReintentar={() => {
          setCargando(true)
          setIntento((previo) => previo + 1)
        }}
      />
    )
  }

  return (
    <div className="panel panel-empresas">
      <CabeceraPhishGuard
        seccion="Tu empresa"
        titulo={organizacion ? nombreEmpresa(organizacion.nombre_empresa) : 'Todavía no tenés PhishGuard'}
        texto={
          organizacion
            ? 'Las personas de tu equipo que van a recibir los mensajes de prueba. Sumalas de a una o con una planilla de Excel.'
            : 'Se empieza con un piloto gratis. SafeLink sigue disponible.'
        }
      />

      <div className="te-fila">
        {plan && <PlanContratado plan={plan} vigencia={vigenciaDelPlan(organizacion)} />}

        {organizacion && !cargandoMembresia && (
          <DatosEmpresa
            correo={sesion?.user?.email ?? ''}
            puedeEditar={esAdministrador(rol)}
            alGuardar={alGuardarEmpresa}
          />
        )}
      </div>

      {!organizacion ? (
        <p className="panel-vacio">
          Cuando habilitemos el piloto en tu cuenta vas a poder cargar el equipo y armar simulaciones.{' '}
          <Link to="/piloto">Pedí un piloto</Link>.
        </p>
      ) : (
        <>
          <section ref={sumar} className="panel-seccion te-agregar a-la-vista">
            <h2>Sumar personas</h2>
            <CorreosAprobados aprobados={aprobados} quien={quien} />
            {esAdministrador(rol) && !cargandoMembresia ? (
              <div className="te-pestanas" role="tablist" aria-label="Cómo sumar personas">
                <button type="button" role="tab" aria-selected={modoAgregar === 'una'} className={modoAgregar === 'una' ? 'te-pestana te-pestana-activa' : 'te-pestana'} onClick={() => cambiarModo('una')}>
                  Una persona
                </button>
                <button type="button" role="tab" aria-selected={modoAgregar === 'planilla'} className={modoAgregar === 'planilla' ? 'te-pestana te-pestana-activa' : 'te-pestana'} onClick={() => cambiarModo('planilla')}>
                  Desde una planilla de Excel
                </button>
              </div>
            ) : null}
            {modoAgregar === 'planilla' && esAdministrador(rol) && !cargandoMembresia ? (
              <>
                <p className="te-ayuda">Antes de cargar te mostramos qué va a entrar, persona por persona.</p>
                <ImportarCsv
                  empleados={empleados}
                  plan={plan}
                  aprobados={aprobados}
                  quien={quien}
                  alTerminar={async () => {
                    const estado = await cargar()
                    if (estado.fallo || !estado.organizacion) {
                      setErrorLista('Las personas ya se cargaron, pero no pudimos actualizar esta lista. Volvé a abrir la página para verlas.')
                      return
                    }
                    setErrorLista(null)
                    setOrganizacion(estado.organizacion)
                    setEmpleados(estado.empleados)
                  }}
                />
              </>
            ) : (
              <>
                <p className="te-ayuda">Con el nombre y el correo alcanza. El área sirve para ver después en qué sector conviene reforzar.</p>
            <form className="panel-form panel-form-fila panel-form-empleado" onSubmit={agregarEmpleado}>
              <label className="panel-campo">
                <span>Nombre</span>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
              </label>
              <label className="panel-campo">
                <span>Correo</span>
                <input
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  required
                />
              </label>
              <label className="panel-campo">
                <span>Área</span>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="General"
                  list="areas-empresa"
                />
                <datalist id="areas-empresa">
                  {areasEmpresa.map((nombreArea) => (
                    <option key={nombreArea} value={nombreArea} />
                  ))}
                </datalist>
              </label>
              <button type="submit" className="panel-boton" disabled={agregando} aria-busy={agregando}>
                {agregando ? 'Agregando…' : 'Agregar'}
              </button>
            </form>
                {error && <AvisoALaVista className="panel-error" role="alert">{error}</AvisoALaVista>}
                {sumada && <AvisoALaVista className="panel-ok">{`Sumamos a ${sumada}. Ya está en la lista.`}</AvisoALaVista>}
              </>
            )}
          </section>

          <section className="panel-seccion">
            <div className="te-personas-cabeza">
              <h2>Personas · {empleados.length}</h2>
              {empleados.length > 0 ? (
                <label className="te-buscar">
                  <span className="visualmente-oculto">Buscar por nombre o correo</span>
                  <input type="search" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} placeholder="Buscar por nombre o correo" />
                </label>
              ) : null}
            </div>
            {errorLista && <AvisoALaVista className="panel-error" role="alert">{errorLista}</AvisoALaVista>}
            {empleados.length === 0 ? (
              <p className="panel-vacio">
                Todavía no cargaste a nadie. Sin personas no hay campaña.
              </p>
            ) : (
              <>
                <div className="persona-barra">
                  <label className="panel-campo">
                    <span>Estado</span>
                    <select value={filtroEstado} onChange={(evento) => { setFiltroEstado(evento.target.value); setElegidos([]) }}>
                      <option value="todos">Todos</option>
                      {estadosDe('empleado').map(([valor, texto]) => (
                        <option key={valor} value={valor}>{texto}</option>
                      ))}
                    </select>
                  </label>
                  <label className="panel-campo">
                    <span>Origen</span>
                    <select value={filtroOrigen} onChange={(evento) => { setFiltroOrigen(evento.target.value); setElegidos([]) }}>
                      <option value="todos">Todos</option>
                      {ORIGENES.map(([valor, texto]) => (
                        <option key={valor} value={valor}>{texto}</option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    className={vistaPendientes ? 'persona-filtro persona-filtro-activo' : 'persona-filtro'}
                    aria-pressed={vistaPendientes}
                    onClick={verPendientes}
                  >
                    Pendientes de aprobación ({pendientes.length})
                  </button>
                </div>
                <div className="te-areas" role="group" aria-label="Filtrar por área">
                  {['todas', ...areas].map((nombreArea) => {
                    const cantidad = nombreArea === 'todas' ? empleados.length : empleados.filter((persona) => (persona.departamento || 'General') === nombreArea).length
                    return (
                      <button
                        key={nombreArea}
                        type="button"
                        className={filtroArea === nombreArea ? 'te-area te-area-activa' : 'te-area'}
                        aria-pressed={filtroArea === nombreArea}
                        onClick={() => {
                          setFiltroArea(nombreArea)
                          setElegidos([])
                        }}
                      >
                        {nombreArea === 'todas' ? null : (
                          <span className={`te-area-punto sg-tono-area-${tonoDeArea(nombreArea, areasTono)}`} aria-hidden="true" />
                        )}
                        {nombreArea === 'todas' ? 'Todas' : nombreArea} · {cantidad}
                      </button>
                    )
                  })}
                </div>
                {avisoLista && <AvisoALaVista className="panel-aviso">{avisoLista}</AvisoALaVista>}
                {esAdministrador(rol) && !cargandoMembresia && vistaPendientes && pendientesVisibles.length > 0 && (
                  <div className="persona-lote">
                    <button
                      type="button"
                      className="panel-boton"
                      disabled={enElLote.length === 0 || resolviendo.length > 0}
                      onClick={() => cambiarEstado(enElLote, 'activo')}
                    >
                      {botonDeLote('Aprobar seleccionadas', enElLote.length)}
                    </button>
                    <button
                      type="button"
                      className="panel-boton-borde"
                      disabled={enElLote.length === 0 || resolviendo.length > 0}
                      onClick={() => cambiarEstado(enElLote, 'rechazado')}
                    >
                      {botonDeLote('Rechazar seleccionadas', enElLote.length)}
                    </button>
                  </div>
                )}
                {visibles.length === 0 ? (
                  <p ref={lista} className="panel-vacio a-la-vista">
                    {textoSinPersonas({ pendientes: pendientes.length, vistaPendientes })}
                  </p>
                ) : (
                  <div ref={lista} className="csv-tabla-wrap a-la-vista">
                    <table className="csv-tabla persona-tabla">
                      <caption>
                        {vistaPendientes ? 'Pendientes de aprobación' : `Personas filtradas: ${visibles.length}`}
                      </caption>
                      <thead>
                        <tr>
                          {esAdministrador(rol) && !cargandoMembresia && vistaPendientes && (
                            <th>
                              <input
                                type="checkbox"
                                checked={todasElegidas}
                                onChange={alternarTodas}
                                aria-label="Seleccionar todas las pendientes"
                              />
                            </th>
                          )}
                          <th>Persona</th>
                          <th>Área</th>
                          <th>Origen</th>
                          <th>Estado</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibles.map((empleado) => {
                          const ocupado = resolviendo.includes(empleado.id)
                          const pendiente = empleado.estado === 'pendiente_aprobacion'
                          return (
                            <tr key={empleado.id}>
                              {esAdministrador(rol) && !cargandoMembresia && vistaPendientes && (
                                <td>
                                  {pendiente && (
                                    <input
                                      type="checkbox"
                                      checked={elegidos.includes(empleado.id)}
                                      onChange={() => alternarElegido(empleado.id)}
                                      aria-label={`Seleccionar a ${empleado.nombre}`}
                                      disabled={ocupado}
                                    />
                                  )}
                                </td>
                              )}
                              <td>
                                <span className="te-persona">
                                  <span
                                    className={`te-iniciales sg-avatar-area sg-tono-area-${tonoDeArea(empleado.departamento, areasTono)}`}
                                    aria-hidden="true"
                                  >
                                    {iniciales(empleado.nombre)}
                                  </span>
                                  <span>
                                    {empleado.nombre}
                                    <small>{empleado.email}</small>
                                  </span>
                                </span>
                              </td>
                              <td>
                                <span className="te-area-celda">
                                  <span
                                    className={`te-area-punto sg-tono-area-${tonoDeArea(empleado.departamento, areasTono)}`}
                                    aria-hidden="true"
                                  />
                                  {empleado.departamento || 'General'}
                                </span>
                              </td>
                              <td>
                                <span className="persona-badge persona-badge-origen">
                                  {etiqueta(ORIGENES, empleado.origen || 'manual')}
                                </span>
                              </td>
                              <td>
                                <span className={claseEstado(empleado.estado)}>
                                  {etiquetaEstado('empleado', empleado.estado)}
                                </span>
                              </td>
                              <td>
                                <div className="persona-acciones">
                                  {esAdministrador(rol) && !cargandoMembresia && pendiente && (
                                    <>
                                      <button
                                        type="button"
                                        className="persona-accion"
                                        disabled={ocupado}
                                        onClick={() => cambiarEstado([empleado.id], 'activo')}
                                      >
                                        {ocupado ? 'Guardando…' : 'Aprobar'}
                                      </button>
                                      <button
                                        type="button"
                                        className="persona-accion persona-accion-rechazar"
                                        disabled={ocupado}
                                        onClick={() => cambiarEstado([empleado.id], 'rechazado')}
                                      >
                                        Rechazar
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    className="empleado-quitar"
                                    disabled={ocupado}
                                    aria-label={`Quitar a ${empleado.nombre}`}
                                    onClick={() => {
                                      setErrorQuitar(null)
                                      setPorQuitar(empleado)
                                    }}
                                  >
                                    Quitar
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                {resolviendo.length > 0 && (
                  <p className="panel-estado" aria-live="polite">Guardando el cambio…</p>
                )}
              </>
            )}
          </section>
        </>
      )}

      {porQuitar ? (
        <Confirmar
          titulo={`¿Quitar a ${porQuitar.nombre}?`}
          texto={
            porQuitar.email !== sesion?.user?.email && aprobadoUnoPorUno(porQuitar.email, aprobados)
              ? 'También se borra cómo le fue en las simulaciones, y para volver a sumarla vamos a tener que aprobar su correo otra vez. No se puede deshacer.'
              : 'También se borra cómo le fue en las simulaciones. No se puede deshacer.'
          }
          accion="Quitar"
          accionOcupada="Quitando…"
          ocupado={quitando}
          error={errorQuitar}
          alConfirmar={quitarEmpleado}
          alCerrar={() => setPorQuitar(null)}
        />
      ) : null}
    </div>
  )
}

export default PanelEmpresa
