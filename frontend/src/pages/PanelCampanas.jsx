import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation } from 'react-router'
import { ChatText } from '@phosphor-icons/react/dist/csr/ChatText'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { PauseCircle } from '@phosphor-icons/react/dist/csr/PauseCircle'
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo'
import { rutaEnApp } from '../lib/esAppNativa.js'
import AsiLeLlega from '../components/AsiLeLlega.jsx'
import AvisoALaVista from '../components/AvisoALaVista.jsx'
import CabeceraPhishGuard from '../components/CabeceraPhishGuard.jsx'
import GenerarPlantillaIA from '../components/GenerarPlantillaIA.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import NoCargo from '../components/NoCargo.jsx'
import { destinatarios } from '../lib/asiLeLlega.js'
import { guardarBorradorCampana, leerBorradorCampana, olvidarBorradorCampana } from '../lib/borradorCampana.js'
import { enlaceCorreo } from '../lib/contacto.js'
import { copiarTexto } from '../lib/copiar.js'
import {
  copiasDelEnvio,
  cuentaDeEnvios,
  enlaceDePractica,
  estadoDelEnvio,
  fraseDeEnvios,
  textoBien,
  textoExplicacion,
  textoKit,
  textoSimulacion,
} from '../lib/enviosCampana.js'
import { etiquetaEstado } from '../lib/estados.js'
import { sinMoverse, verDesdeArriba } from '../lib/irAlLugar.js'
import { completarEventos, leerTodo } from '../lib/leerTodo.js'
import { mensajeDeError, SIN_CONEXION } from '../lib/mensajeDeError.js'
import { mandarHastaTerminar, progresoDelEnvio, textoDelEnvio, textoDelRefuerzo } from '../lib/mandarCampana.js'
import { notaDelRefuerzo, pausaDelPlan, vigenciaDelPlan } from '../lib/planPhishguard.js'
import { supabase } from '../lib/supabase.js'
import { fechaDeSalida, porFechaDeSalida } from '../lib/tableroEquipo.js'
import { useSesion } from '../lib/useSesion.js'
import {
  alternarGrupo,
  areasDeEmpleados,
  CANALES_CAMPANA,
  categoriasDePlantillas,
  cuantasPersonas,
  estadoGrupo,
  etiquetaCategoria,
  etiquetaDificultad,
  faltaEnPaso,
  filtrarPorCategoria,
  nombrePorDefecto,
  PASOS_CAMPANA,
  puedeIrAlPaso,
  resumenFila,
  textoDeFila,
  vistaPrevia,
} from '../lib/armarCampana.js'
import './Panel.css'
import './Campanas.css'

const CANALES = CANALES_CAMPANA
const ICONO_CANAL = { email: EnvelopeSimple, whatsapp: WhatsappLogo, sms: ChatText }

function DibujoCanal({ canal }) {
  if (canal === 'email') {
    return (
      <span className="nc-dibujo nc-dibujo-correo" aria-hidden="true">
        <span className="nc-dibujo-hoja">
          <i className="nc-dibujo-titulo" />
          <i />
          <i className="nc-dibujo-corta" />
          <i className="nc-dibujo-boton" />
        </span>
      </span>
    )
  }
  return (
    <span className={`nc-dibujo nc-dibujo-${canal}`} aria-hidden="true">
      <span className="nc-dibujo-burbuja">
        <i />
        <i className="nc-dibujo-corta" />
        <i className="nc-dibujo-enlace" />
      </span>
    </span>
  )
}

function etiquetaCanal(canal) {
  return CANALES.find((c) => c.id === canal)?.etiqueta ?? canal
}

function fecha(valor) {
  if (!valor) return ''
  return new Date(valor).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function claseCampana(estado) {
  if (estado === 'en_proceso') return 'persona-badge persona-badge-activo'
  if (estado === 'programada') return 'persona-badge persona-badge-aprobacion'
  return 'persona-badge persona-badge-inactivo'
}

const COPIAS = {
  simulacion: { boton: 'Copiar simulación', texto: textoSimulacion },
  bien: { boton: 'Copiar “lo hiciste bien”', texto: (campana, evento, origen) => textoBien(evento, origen) },
  explicacion: { boton: 'Copiar la explicación', texto: (campana, evento, origen) => textoExplicacion(evento, origen) },
}

function Envio({ campana, evento, copiado, onCopiar }) {
  const origen = window.location.origin
  const estado = estadoDelEnvio(evento, campana.canal)
  const copias = copiasDelEnvio(evento)
  return (
    <li>
      <p>
        {evento.empleados?.nombre ?? 'Empleado'}
        {' · '}
        {estado.texto}
        {evento.hizo_clic && evento.fecha_evento ? ` · ${fecha(evento.fecha_evento)}` : ''}
      </p>
      {estado.nota && <p className="historial-meta">{estado.nota}</p>}
      <p className="historial-meta">{enlaceDePractica(origen, evento.token_unico)}</p>
      {copias.length > 0 && (
        <div className="panel-acciones">
          {copias.map((tipo) => (
            <button
              key={tipo}
              type="button"
              className="panel-boton panel-boton-borde"
              onClick={() => onCopiar(`${evento.id}-${tipo}`, COPIAS[tipo].texto(campana, evento, origen))}
            >
              {copiado === `${evento.id}-${tipo}` ? 'Copiado' : COPIAS[tipo].boton}
            </button>
          ))}
        </div>
      )}
    </li>
  )
}

function Avance({ envio }) {
  const avance = progresoDelEnvio(envio, envio.total)
  return (
    <div className="nc-envio" aria-live="polite">
      <p>
        <strong>{envio.canal === 'email' ? avance.texto : 'Mandándote los mensajes a tu correo…'}</strong>
        {envio.canal === 'email' ? 'No cierres esta pestaña hasta que termine.' : null}
      </p>
      <span className="nc-envio-barra" aria-hidden="true">
        <i style={{ width: `${Math.max(avance.porcentaje, 6)}%` }} />
      </span>
    </div>
  )
}

function EstadoDelEnvio({ envio, respuesta }) {
  if (envio) return <Avance envio={envio} />
  return (
    <>
      {respuesta.tono === 'bien' ? (
        <p className="panel-aviso" role="status">
          {respuesta.texto}
        </p>
      ) : (
        <AvisoALaVista className="panel-error">{respuesta.texto}</AvisoALaVista>
      )}
      {respuesta.mailto ? (
        <div className="panel-acciones">
          <a className="panel-boton" href={respuesta.mailto}>
            Abrir mi correo con los enlaces
          </a>
        </div>
      ) : null}
    </>
  )
}

const EVENTO = '*, empleados(nombre, email, departamento, estado)'

async function cargar() {
  const vacio = { fallo: false, organizacion: null, plantillas: [], empleados: [], campanas: [] }

  const { data: orgs, error: falloOrg } = await supabase
    .from('organizaciones')
    .select('*')
    .limit(1)

  if (falloOrg) return { ...vacio, fallo: true }

  const org = orgs?.[0] ?? null
  if (!org) return vacio

  const [mensajes, personas, leidas] = await Promise.all([
    supabase
      .from('plantillas_phishing')
      .select('id, titulo, categoria, nivel_dificultad, canal, asunto_mail, remitente_falso, cuerpo_html, amenaza_dominio')
      .order('nivel_dificultad'),
    leerTodo((desde, hasta) =>
      supabase
        .from('empleados')
        .select('id, nombre, email, departamento')
        .eq('estado', 'activo')
        .order('nombre')
        .order('id')
        .range(desde, hasta),
    ),
    supabase
      .from('campanas')
      .select(
        `id, nombre_campana, estado, canal, es_refuerzo, fecha_inicio, creado_en, plantilla_id, extra, plantillas_phishing(titulo, asunto_mail, remitente_falso, cuerpo_html), eventos_simulacion(${EVENTO})`,
      )
      .order('creado_en', { ascending: false }),
  ])
  if (mensajes.error || personas.error || leidas.error) return { ...vacio, fallo: true }

  const completas = await completarEventos(leidas.data, (campanaId, desde, hasta) =>
    supabase.from('eventos_simulacion').select(EVENTO).eq('campana_id', campanaId).order('id').range(desde, hasta),
  )
  if (completas.error) return { ...vacio, fallo: true }

  return {
    fallo: false,
    organizacion: org,
    plantillas: mensajes.data ?? [],
    empleados: personas.data,
    campanas: [...completas.campanas].sort(porFechaDeSalida),
  }
}

function PanelCampanas() {
  const { sesion } = useSesion()
  const usuarioId = sesion?.user?.id ?? null
  const location = useLocation()
  const [organizacion, setOrganizacion] = useState(null)
  const [plantillas, setPlantillas] = useState([])
  const [empleados, setEmpleados] = useState([])
  const [campanas, setCampanas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [lista, setLista] = useState(false)
  const [noCargo, setNoCargo] = useState(false)
  const [intento, setIntento] = useState(0)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [avisoPlantilla, setAvisoPlantilla] = useState('')

  const [canal, setCanal] = useState('whatsapp')
  const [plantillaId, setPlantillaId] = useState('')
  const [nombre, setNombre] = useState('')
  const [elegidos, setElegidos] = useState([])
  const [cantidadAzar, setCantidadAzar] = useState(5)
  const [creando, setCreando] = useState(false)
  const [abierta, setAbierta] = useState(() => location.state?.abrir ?? null)
  const [copiado, setCopiado] = useState(null)
  const [respuesta, setRespuesta] = useState(null)
  const [confirmarBorrar, setConfirmarBorrar] = useState(null)
  const [borrando, setBorrando] = useState(null)
  const [errorBorrar, setErrorBorrar] = useState(null)
  const [envio, setEnvio] = useState(null)
  const [lanzando, setLanzando] = useState(null)
  const [vista, setVista] = useState(() => (location.state?.abrir || location.state?.vista === 'lista' ? 'lista' : 'nueva'))
  const [paso, setPaso] = useState(0)
  const armador = useRef(null)
  const [areaPedida] = useState(() => (location.state?.abrir ? '' : (location.state?.area ?? '')))

  const [categoria, setCategoria] = useState('')
  const delCanal = useMemo(
    () => plantillas.filter((p) => p.canal === canal || p.canal === 'todos'),
    [plantillas, canal],
  )
  const categorias = useMemo(() => categoriasDePlantillas(delCanal), [delCanal])
  const categoriaActiva = categorias.some((c) => c.etiqueta === categoria) ? categoria : ''
  const visibles = useMemo(() => filtrarPorCategoria(delCanal, categoriaActiva), [delCanal, categoriaActiva])
  const areas = useMemo(() => areasDeEmpleados(empleados), [empleados])
  const plantillaElegida = plantillas.find((p) => p.id === plantillaId) ?? null
  const canalElegido = CANALES.find((c) => c.id === canal)
  const armado = { canal, plantillaId, elegidos }
  const pasoActual = PASOS_CAMPANA[paso]
  const falta = faltaEnPaso(pasoActual.id, armado)
  const para = useMemo(() => destinatarios(empleados, elegidos), [empleados, elegidos])
  const vigencia = vigenciaDelPlan(organizacion)
  const pausa = pausaDelPlan(vigencia)
  const mandandoCorreos = envio?.canal === 'email'
  const enviada = envio ?? respuesta
  const envioEnLaFila = Boolean(enviada) && vista === 'lista' && abierta === enviada.id

  useEffect(() => {
    if (!mandandoCorreos) return undefined
    function alCerrar(evento) {
      evento.preventDefault()
    }
    window.addEventListener('beforeunload', alCerrar)
    return () => window.removeEventListener('beforeunload', alCerrar)
  }, [mandandoCorreos])

  function valorDelPaso(id) {
    if (id === 'canal') return canalElegido?.etiqueta ?? 'Falta elegir'
    if (id === 'mensaje') return plantillaElegida?.titulo ?? 'Falta elegir'
    if (id === 'personas') return cuantasPersonas(elegidos.length)
    return 'Último paso'
  }

  function irAlPaso(indice) {
    if (!puedeIrAlPaso(indice, armado)) return
    flushSync(() => {
      setPaso(indice)
      setError(null)
      setAvisoPlantilla('')
    })
    armador.current.querySelector('h2').focus({ preventScroll: true })
    verDesdeArriba(armador.current, window)
  }

  useEffect(() => {
    let activo = true

    cargar().then((estado) => {
      if (!activo) return
      setNoCargo(estado.fallo)
      setCargando(false)
      if (estado.fallo) return
      setOrganizacion(estado.organizacion)
      setPlantillas(estado.plantillas)
      setEmpleados(estado.empleados)
      setCampanas(estado.campanas)
      const borrador = areaPedida ? null : leerBorradorCampana(usuarioId, estado)
      if (borrador) {
        setCanal(borrador.canal)
        setPlantillaId(borrador.plantillaId)
        setElegidos(borrador.elegidos)
        setNombre(borrador.nombre)
        setPaso(borrador.paso)
      }
      setLista(true)
      const delArea = areaPedida
        ? estado.empleados.filter((persona) => (persona.departamento?.trim() || 'General') === areaPedida).map((persona) => persona.id)
        : []
      if (delArea.length > 0) {
        setElegidos(delArea)
        setAviso(
          `Ya elegimos a ${delArea.length === 1 ? 'la persona' : `las ${delArea.length} personas`} de ${areaPedida} para el refuerzo. Elegí por dónde y qué mensaje.`,
        )
      }
    })
    return () => {
      activo = false
    }
  }, [areaPedida, intento, usuarioId])

  useEffect(() => {
    if (lista) guardarBorradorCampana(usuarioId, { canal, plantillaId, elegidos, nombre, paso })
  }, [lista, usuarioId, canal, plantillaId, elegidos, nombre, paso])

  function alternar(id) {
    setElegidos((previo) =>
      previo.includes(id) ? previo.filter((x) => x !== id) : [...previo, id],
    )
  }

  function usarPlantillaGenerada(fila) {
    flushSync(() => {
      setPlantillas((previo) => [fila, ...previo])
      setCategoria('')
      setPlantillaId(fila.id)
      setAvisoPlantilla('Plantilla creada y elegida. Revisala o seguí con a quiénes.')
    })
    verDesdeArriba(armador.current, window)
  }

  function elegirAlAzar() {
    if (empleados.length === 0) return
    const cuantos = Math.max(1, Math.min(Number(cantidadAzar) || 1, empleados.length))
    const mezclados = [...empleados]
    for (let i = mezclados.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[mezclados[i], mezclados[j]] = [mezclados[j], mezclados[i]]
    }
    setElegidos(mezclados.slice(0, cuantos).map((e) => e.id))
  }

  function alEnviar(evento) {
    evento.preventDefault()
    if (pasoActual.id !== 'revisar' && !falta) irAlPaso(paso + 1)
  }

  async function crearCampana() {
    setError(null)
    setAviso(null)
    setRespuesta(null)
    if (elegidos.length === 0) {
      setError('Elegí al menos una persona.')
      return
    }

    if (!plantillaId) {
      setError('Elegí qué mensaje querés mandar.')
      return
    }

    setCreando(true)
    const id = crypto.randomUUID()
    const ahora = new Date().toISOString()
    const campana = {
      id,
      plantilla_id: plantillaId || null,
      nombre_campana: nombre.trim() || nombrePorDefecto(plantillaElegida),
      estado: 'en_proceso',
      canal,
      fecha_inicio: ahora,
    }
    const envios = elegidos.map((empleadoId) => ({
      campana_id: id,
      empleado_id: empleadoId,
      token_unico: crypto.randomUUID().replaceAll('-', ''),
    }))
    const { error: falloCampana } = await supabase.from('campanas').insert({ ...campana, organizacion_id: organizacion.id })

    if (falloCampana) {
      setCreando(false)
      setError(mensajeDeError(falloCampana, `No se pudo crear la campaña. ${SIN_CONEXION}`))
      return
    }

    const { error: falloEventos } = await supabase.from('eventos_simulacion').insert(envios)

    if (falloEventos) {
      await supabase.from('campanas').delete().eq('id', id)
      setCreando(false)
      setError(mensajeDeError(falloEventos, `No se pudo crear la campaña. ${SIN_CONEXION}`))
      return
    }

    olvidarBorradorCampana()
    const estado = await cargar()
    const creada = estado.campanas.find((c) => c.id === id) ?? {
      ...campana,
      creado_en: ahora,
      plantillas_phishing: plantillaElegida,
      eventos_simulacion: envios.map((envioNuevo) => ({
        ...envioNuevo,
        id: envioNuevo.token_unico,
        empleados: empleados.find((persona) => persona.id === envioNuevo.empleado_id),
      })),
    }
    setCreando(false)
    if (estado.fallo) setCampanas((previas) => [creada, ...previas])
    else setCampanas(estado.campanas)
    setNombre('')
    setElegidos([])
    setPlantillaId('')
    setPaso(0)
    flushSync(() => {
      setVista('lista')
      setAbierta(id)
    })
    document.getElementById(`campana-${id}`)?.scrollIntoView({ block: 'start' })
    await mandar(creada)
  }

  async function mandar(campana, { reintentar = false } = {}) {
    setError(null)
    setAviso(null)
    setRespuesta(null)
    const cuenta = cuentaDeEnvios(campana.eventos_simulacion ?? [], campana.canal)
    setEnvio({
      id: campana.id,
      canal: campana.canal,
      hechos: 0,
      total: cuenta.porSalir + (reintentar ? cuenta.rechazados + cuenta.sinAprobar : 0),
    })
    const resultado = await mandarHastaTerminar(
      (cuerpo) => supabase.functions.invoke('phishguard-avisar-campana', { body: cuerpo }),
      {
        campanaId: campana.id,
        origen: window.location.origin,
        reintentar,
        alAvanzar: ({ hechos }) => setEnvio((previo) => (previo ? { ...previo, hechos } : previo)),
      },
    )
    const estado = await cargar()
    if (!estado.fallo) setCampanas(estado.campanas)
    setEnvio(null)

    const { sinAprobar } = cuentaDeEnvios(
      estado.campanas.find((una) => una.id === campana.id)?.eventos_simulacion ?? [],
      campana.canal,
    )
    const mensaje = textoDelEnvio({ ...resultado, sinAprobar }, campana.canal)
    const correo = sesion?.user?.email ?? ''
    const aMano = mensaje.tono === 'mal' && campana.canal !== 'email' && resultado.motivo !== 'plan' && correo && campana.nombre_campana
    setRespuesta({
      id: campana.id,
      ...mensaje,
      mailto: aMano
        ? enlaceCorreo(`Campaña lista: ${campana.nombre_campana}`, correo, textoKit(campana, window.location.origin))
        : '',
    })
  }

  function abrirCampana(cabecera, id) {
    sinMoverse(cabecera, () => flushSync(() => setAbierta(id)), window)
  }

  async function copiarYMarcar(clave, texto) {
    const ok = await copiarTexto(texto)
    if (!ok) {
      setRespuesta({ id: abierta, tono: 'mal', texto: 'No se pudo copiar. Seleccioná el enlace de esa persona y copialo a mano.' })
      return
    }
    setCopiado(clave)
    window.setTimeout(() => {
      setCopiado((actual) => (actual === clave ? null : actual))
    }, 2000)
  }

  async function borrarCampana(id) {
    setError(null)
    setAviso(null)
    setRespuesta(null)
    setErrorBorrar(null)
    setBorrando(id)
    const { error: fallo } = await supabase.from('campanas').delete().eq('id', id)
    setBorrando(null)
    if (fallo) {
      setErrorBorrar(mensajeDeError(fallo, `No se pudo borrar la campaña. ${SIN_CONEXION}`))
      return
    }
    setConfirmarBorrar(null)
    if (abierta === id) setAbierta(null)
    setCampanas((previas) => previas.filter((campana) => campana.id !== id))
    setAviso('La campaña se borró. Los clics de esa ronda ya no entran en el informe.')
  }

  async function lanzarRefuerzo(id) {
    setError(null)
    setAviso(null)
    setRespuesta(null)
    setLanzando(id)
    const { error: fallo } = await supabase.rpc('phishguard_lanzar_refuerzo', {
      p_campana_id: id,
    })
    if (fallo) {
      setLanzando(null)
      setRespuesta({ id, tono: 'mal', texto: mensajeDeError(fallo, `No se pudo lanzar el refuerzo. ${SIN_CONEXION}`) })
      return
    }
    const estado = await cargar()
    setLanzando(null)
    if (estado.fallo) {
      await mandar({ ...campanas.find((c) => c.id === id), eventos_simulacion: [] })
      return
    }
    setCampanas(estado.campanas)
    setAbierta(id)
    const lanzada = estado.campanas.find((c) => c.id === id)
    if (!lanzada?.eventos_simulacion?.length) {
      setRespuesta({
        id,
        tono: 'mal',
        texto: 'Ese refuerzo no salió: las personas que habían caído ya no están activas en tu equipo.',
      })
      return
    }
    await mandar(lanzada)
  }

  if (cargando) return <p className="panel-estado">Cargando tus campañas…</p>

  if (noCargo) {
    return (
      <NoCargo
        titulo="No pudimos cargar tus campañas"
        alReintentar={() => {
          setCargando(true)
          setIntento((previo) => previo + 1)
        }}
      />
    )
  }

  if (!organizacion) {
    return (
      <div className="panel panel-empresas">
        <CabeceraPhishGuard titulo="Campañas" texto="Esta cuenta todavía no tiene PhishGuard. SafeLink sigue disponible." />
        <p className="panel-vacio">
          PhishGuard empieza con un piloto gratis. <Link to="/piloto">Pedí un piloto</Link>.
        </p>
      </div>
    )
  }

  return (
    <div className="panel panel-empresas">
      <CabeceraPhishGuard
        seccion="Campañas"
        titulo={pausa ? 'Tus simulaciones' : 'Mandá una simulación'}
        texto={
          pausa
            ? 'Acá siguen las que ya mandaste, con cómo le fue a cada persona.'
            : 'Elegí por dónde, qué mensaje y a quiénes. Quien toque el enlace ve una página de práctica y después la explicación. A las 3 semanas le sale solo un refuerzo un poco más difícil.'
        }
      />

      {aviso && <AvisoALaVista className="panel-aviso">{aviso}</AvisoALaVista>}
      {enviada && !envioEnLaFila && <EstadoDelEnvio envio={envio} respuesta={respuesta} />}

      <div className="nc-vistas" role="tablist" aria-label="Campañas">
        <button
          type="button"
          role="tab"
          id="nc-tab-nueva"
          aria-controls="nc-panel-nueva"
          aria-selected={vista === 'nueva'}
          className={vista === 'nueva' ? 'nc-vista-tab nc-vista-actual' : 'nc-vista-tab'}
          onClick={() => setVista('nueva')}
        >
          Nueva campaña
        </button>
        <button
          type="button"
          role="tab"
          id="nc-tab-lista"
          aria-controls="nc-panel-lista"
          aria-selected={vista === 'lista'}
          className={vista === 'lista' ? 'nc-vista-tab nc-vista-actual' : 'nc-vista-tab'}
          onClick={() => setVista('lista')}
        >
          Tus campañas <span className="nc-vista-cuenta">{campanas.length}</span>
        </button>
      </div>

      {vista === 'nueva' && (
        <div className="nc-panel" id="nc-panel-nueva" role="tabpanel" aria-labelledby="nc-tab-nueva">
          {pausa ? (
            <section className="nc-pausa" aria-labelledby="nc-pausa-titulo">
              <IconoDuo icono={PauseCircle} tono="amarillo" tamano="grande" />
              <h2 id="nc-pausa-titulo">{pausa.titulo}</h2>
              <p>{pausa.texto}</p>
              <p>{pausa.nota}</p>
              <div className="nc-pausa-botones">
                <Link className="panel-boton" to="/adquirir">
                  {pausa.boton}
                </Link>
                {campanas.length > 0 ? (
                  <button type="button" className="panel-boton panel-boton-borde" onClick={() => setVista('lista')}>
                    Ver tus campañas
                  </button>
                ) : null}
              </div>
            </section>
          ) : empleados.length === 0 ? (
            <p className="panel-vacio">
              Para mandar una simulación primero cargá a tu equipo. <Link to={rutaEnApp('/panel/empresa')}>Cargar personas</Link>.
            </p>
          ) : (
            <form className="nc" onSubmit={alEnviar}>
              <div className="nc-izq" ref={armador}>
                <ol className="nc-guia" aria-label="Pasos">
                  {PASOS_CAMPANA.map((p, i) => {
                    const hecho = i < paso && !faltaEnPaso(p.id, armado)
                    const clase = ['nc-guia-paso', i === paso && 'nc-guia-actual', hecho && 'nc-guia-hecho']
                      .filter(Boolean)
                      .join(' ')
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          className={clase}
                          aria-current={i === paso ? 'step' : undefined}
                          disabled={!puedeIrAlPaso(i, armado)}
                          onClick={() => irAlPaso(i)}
                        >
                          <span className="nc-numero" aria-hidden="true">{hecho ? '✓' : i + 1}</span>
                          <span className="nc-guia-texto">
                            <strong>{p.titulo}</strong>
                            <small>{valorDelPaso(p.id)}</small>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ol>

                <section className="nc-tarjeta" aria-labelledby={`nc-${pasoActual.id}`}>
                  {pasoActual.id === 'canal' && (
                    <>
                      <h2 id="nc-canal" tabIndex={-1}>¿Por dónde se lo mandás?</h2>
                      <p className="nc-ayuda">Elegí el canal en el que tu equipo suele recibir engaños.</p>
                      <div className="nc-opciones" role="radiogroup" aria-label="Canal">
                        {CANALES.map((c) => (
                          <label key={c.id} className={canal === c.id ? 'nc-canal nc-elegido' : 'nc-canal'}>
                            <input
                              type="radio"
                              name="canal"
                              value={c.id}
                              checked={canal === c.id}
                              onChange={() => {
                                setCanal(c.id)
                                setPlantillaId('')
                              }}
                            />
                            <DibujoCanal canal={c.id} />
                            <span className="nc-canal-nombre">
                              <IconoDuo icono={ICONO_CANAL[c.id]} tono="pg" tamano="chico" />
                              <strong>{c.etiqueta}</strong>
                            </span>
                            <span className="nc-canal-detalle">{c.detalle}</span>
                          </label>
                        ))}
                      </div>
                    </>
                  )}

                  {pasoActual.id === 'mensaje' && (
                    <>
                      <h2 id="nc-mensaje" tabIndex={-1}>¿Qué mensaje le llega?</h2>
                      <p className="nc-ayuda">
                        Son mensajes de prueba que imitan engaños reales por {canalElegido?.etiqueta}. Nadie pierde nada si cae.
                      </p>
                      {avisoPlantilla ? <p className="panel-aviso" role="status">{avisoPlantilla}</p> : null}
                      {categorias.length > 1 && (
                        <div className="nc-categorias" role="group" aria-label="Filtrar por categoría">
                          <button
                            type="button"
                            className={categoriaActiva === '' ? 'nc-categoria nc-categoria-activa' : 'nc-categoria'}
                            aria-pressed={categoriaActiva === ''}
                            onClick={() => setCategoria('')}
                          >
                            Todas <span>{delCanal.length}</span>
                          </button>
                          {categorias.map((c) => (
                            <button
                              key={c.etiqueta}
                              type="button"
                              className={categoriaActiva === c.etiqueta ? 'nc-categoria nc-categoria-activa' : 'nc-categoria'}
                              aria-pressed={categoriaActiva === c.etiqueta}
                              onClick={() => setCategoria(c.etiqueta)}
                            >
                              {c.etiqueta} <span>{c.cantidad}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {visibles.length === 0 ? (
                        <p className="panel-vacio">Todavía no hay mensajes para este canal. Probá con otro o creá uno con Cebo.</p>
                      ) : (
                        <div className="nc-plantillas" role="radiogroup" aria-label="Mensaje">
                          {visibles.map((p) => (
                            <label key={p.id} className={plantillaId === p.id ? 'nc-plantilla nc-elegido' : 'nc-plantilla'}>
                              <input
                                type="radio"
                                name="plantilla"
                                value={p.id}
                                checked={plantillaId === p.id}
                                onChange={() => {
                                  setPlantillaId(p.id)
                                  setAvisoPlantilla('')
                                }}
                              />
                              <strong>{p.titulo}</strong>
                              <span className="nc-datos">
                                {etiquetaCategoria(p.categoria, p.amenaza_dominio)} · {etiquetaDificultad(p.nivel_dificultad)}
                              </span>
                              <span className="nc-mensaje">
                                {p.remitente_falso || p.asunto_mail ? (
                                  <b>{[p.remitente_falso, p.asunto_mail].filter(Boolean).join(' · ')}</b>
                                ) : null}
                                {vistaPrevia(p)}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                      <div className="nc-otra">
                        <p className="nc-ayuda">¿No encontrás uno que sirva? Pedile a Cebo uno a medida.</p>
                        <GenerarPlantillaIA canal={canal} organizacionId={organizacion.id} onCreada={usarPlantillaGenerada} />
                      </div>
                    </>
                  )}

                  {pasoActual.id === 'personas' && (
                    <>
                      <h2 id="nc-personas" tabIndex={-1}>¿A quiénes se lo mandás?</h2>
                      <p className="nc-ayuda">Tocá un área para sumar o sacar a todas sus personas.</p>
                      <div className="nc-areas">
                        <button
                          type="button"
                          className={`nc-area nc-area-${estadoGrupo(empleados.map((e) => e.id), elegidos)}`}
                          aria-pressed={estadoGrupo(empleados.map((e) => e.id), elegidos) === 'todo'}
                          onClick={() => setElegidos(alternarGrupo(empleados.map((e) => e.id), elegidos))}
                        >
                          Todo el equipo · {empleados.length}
                        </button>
                        {areas.map((grupo) => {
                          const estado = estadoGrupo(grupo.ids, elegidos)
                          return (
                            <button
                              key={grupo.area}
                              type="button"
                              className={`nc-area nc-area-${estado}`}
                              aria-pressed={estado === 'todo'}
                              onClick={() => setElegidos(alternarGrupo(grupo.ids, elegidos))}
                            >
                              {grupo.area} · {grupo.ids.length}
                            </button>
                          )
                        })}
                      </div>
                      <div className="nc-azar">
                        <span>O elegí</span>
                        <input
                          type="number"
                          min="1"
                          max={empleados.length}
                          value={cantidadAzar}
                          aria-label="Cuántas personas al azar"
                          onChange={(e) => setCantidadAzar(e.target.value)}
                        />
                        <button type="button" className="nc-link" onClick={elegirAlAzar}>
                          personas al azar
                        </button>
                      </div>
                      <details className="nc-una">
                        <summary>Ver y elegir personas una por una</summary>
                        <div className="nc-checks">
                          {empleados.map((empleado) => (
                            <label className="check-empleado" key={empleado.id}>
                              <input
                                type="checkbox"
                                checked={elegidos.includes(empleado.id)}
                                onChange={() => alternar(empleado.id)}
                              />
                              {empleado.nombre} · {empleado.departamento || 'General'}
                            </label>
                          ))}
                        </div>
                      </details>
                      <p className="nc-elegidas" aria-live="polite">
                        Elegiste: <strong>{cuantasPersonas(elegidos.length)}</strong>
                        {elegidos.length > 0 ? (
                          <button type="button" className="nc-link nc-link-suave" onClick={() => setElegidos([])}>
                            Sacar a todos
                          </button>
                        ) : null}
                      </p>
                    </>
                  )}

                  {pasoActual.id === 'revisar' && (
                    <>
                      <h2 id="nc-revisar" tabIndex={-1}>Revisá y creá la campaña</h2>
                      <div className="nc-revision">
                        <dl className="nc-resumen">
                          <div>
                            <dt>Por dónde</dt>
                            <dd>
                              {canalElegido?.etiqueta}
                              <button type="button" className="nc-link" onClick={() => irAlPaso(0)}>
                                Cambiar
                              </button>
                            </dd>
                          </div>
                          <div>
                            <dt>Mensaje</dt>
                            <dd>
                              {plantillaElegida?.titulo}
                              <button type="button" className="nc-link" onClick={() => irAlPaso(1)}>
                                Cambiar
                              </button>
                            </dd>
                          </div>
                          <div>
                            <dt>A quiénes</dt>
                            <dd>
                              {cuantasPersonas(elegidos.length)}
                              <button type="button" className="nc-link" onClick={() => irAlPaso(2)}>
                                Cambiar
                              </button>
                            </dd>
                          </div>
                        </dl>
                      </div>
                      <label className="nc-nombre">
                        <span>Nombre de la campaña (opcional)</span>
                        <input
                          type="text"
                          value={nombre}
                          onChange={(e) => setNombre(e.target.value)}
                          placeholder={nombrePorDefecto(plantillaElegida)}
                        />
                      </label>
                      <p className="nc-ayuda nc-cuando">
                        {canal === 'email'
                          ? 'Al crearla, el correo sale enseguida a cada persona.'
                          : 'Al crearla, te mandamos a tu correo los mensajes listos para que los envíes vos.'}{' '}
                        {notaDelRefuerzo(vigencia, canal)}
                      </p>
                    </>
                  )}

                  {error && <AvisoALaVista className="panel-error" role="alert">{error}</AvisoALaVista>}

                  <div className="nc-pie">
                    {paso > 0 ? (
                      <button type="button" className="nc-atras" onClick={() => irAlPaso(paso - 1)}>
                        ← Atrás
                      </button>
                    ) : (
                      <span />
                    )}
                    <div className="nc-seguir">
                      {falta ? <span className="nc-falta">{falta}</span> : null}
                      {pasoActual.id === 'revisar' ? (
                        <button
                          key="crear"
                          type="button"
                          className="nc-crear"
                          disabled={creando || Boolean(envio) || !plantillaId || elegidos.length === 0}
                          onClick={crearCampana}
                        >
                          {creando ? 'Creando…' : 'Crear campaña'}
                        </button>
                      ) : (
                        <button
                          key="siguiente"
                          type="button"
                          className="nc-crear"
                          disabled={Boolean(falta)}
                          onClick={() => irAlPaso(paso + 1)}
                        >
                          Siguiente: {PASOS_CAMPANA[paso + 1].titulo}
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              </div>
              <aside className="nc-vivo" aria-label="Vista previa del mensaje">
                <AsiLeLlega canal={canal} plantilla={plantillaElegida} para={para} />
              </aside>
            </form>
          )}
        </div>
      )}

      {vista === 'lista' && (
        <section className="panel-seccion nc-panel" id="nc-panel-lista" role="tabpanel" aria-labelledby="nc-tab-lista">
          <p className="nc-ayuda">Tocá una para ver quién cayó, copiar los mensajes o borrarla.</p>
          {campanas.length === 0 ? (
            <p className="panel-vacio">Todavía no mandaste ninguna simulación.</p>
          ) : (
            <>
              <ul className="campanas nc-lista">
                {campanas.map((campana) => {
                  const evs = campana.eventos_simulacion ?? []
                  const m = cuentaDeEnvios(evs, campana.canal)
                  const fila = resumenFila(evs, campana.canal)
                  const abiertaEsta = abierta === campana.id
                  const salida = textoDelRefuerzo(campana, { enPausa: Boolean(pausa) })
                  const sinRecibir = m.rechazados + m.sinAprobar
                  const incompleta = campana.canal === 'email' && evs.length > 0 && !pausa && m.porSalir + sinRecibir > 0
                  return (
                    <li className="campana" key={campana.id} id={`campana-${campana.id}`}>
                      <button
                        type="button"
                        className="campana-cabecera"
                        aria-expanded={abiertaEsta}
                        onClick={(evento) => abrirCampana(evento.currentTarget, abiertaEsta ? null : campana.id)}
                      >
                        <span className="campana-titulo">
                          <span className="campana-nombre">
                            {campana.nombre_campana}
                            {campana.es_refuerzo && !/^refuerzo/i.test(campana.nombre_campana ?? '') ? ' · refuerzo' : ''}
                          </span>
                          <span className="campana-meta">
                            {salida ? '' : `${fecha(fechaDeSalida(campana)).split(',')[0]} · `}
                            {etiquetaCanal(campana.canal)}
                            {salida ? ` · ${salida}` : ''}
                          </span>
                        </span>
                        <span className="campana-estado">
                          <span className={claseCampana(campana.estado)}>
                            {etiquetaEstado('campana', campana.estado)}
                          </span>
                        </span>
                        <span className="nc-fila-dato">
                          <span className="nc-fila-barra" aria-hidden="true">
                            <i style={{ width: `${fila.porcentaje}%` }} />
                          </span>
                          <span>
                            {textoDeFila(fila, campana)}
                          </span>
                        </span>
                        <span className="nc-fila-ir" aria-hidden="true">{abiertaEsta ? '▴' : '▾'}</span>
                      </button>

                      {abiertaEsta && (
                        <div className="campana-cuerpo">
                          {envioEnLaFila && enviada.id === campana.id && <EstadoDelEnvio envio={envio} respuesta={respuesta} />}

                          {campana.es_refuerzo && campana.estado === 'programada' && !pausa && (
                            <button
                              type="button"
                              className="panel-boton panel-boton-borde"
                              disabled={Boolean(envio) || lanzando === campana.id}
                              onClick={() => lanzarRefuerzo(campana.id)}
                            >
                              {lanzando === campana.id ? 'Lanzando…' : 'Lanzar refuerzo ahora'}
                            </button>
                          )}

                          {incompleta && envio?.id !== campana.id && (
                            <div className="nc-incompleta">
                              <p>
                                {m.porSalir > 0
                                  ? `${m.porSalir === 1 ? 'A 1 persona todavía no le salió' : `A ${m.porSalir} personas todavía no les salió`} el correo.`
                                  : `${sinRecibir === 1 ? '1 dirección' : `${sinRecibir} direcciones`} no ${sinRecibir === 1 ? 'recibió' : 'recibieron'} el correo.`}
                              </p>
                              <button
                                type="button"
                                className="panel-boton"
                                disabled={Boolean(envio)}
                                onClick={() => mandar(campana, { reintentar: m.porSalir === 0 })}
                              >
                                {m.porSalir > 0 ? 'Mandar los que faltan' : 'Probar de nuevo'}
                              </button>
                            </div>
                          )}

                          {evs.length === 0 ? (
                            <p className="panel-vacio">
                              {campana.estado === 'programada'
                                ? 'Todavía no se envió. Cuando salga, aparecen las personas y los enlaces.'
                                : 'Sin destinatarios.'}
                            </p>
                          ) : (
                            <>
                              <h3 className="campana-bloque-titulo">Cómo le fue</h3>
                              <ul className="metricas-franja campana-metricas">
                                <li>
                                  <strong>{m.recibieron}</strong>
                                  <span>{m.recibieron === m.total ? 'Personas' : `Lo recibieron, de ${m.total}`}</span>
                                </li>
                                <li>
                                  <strong>{m.pctClic}%</strong>
                                  <span>Tocaron el enlace · {m.clic}</span>
                                </li>
                                <li>
                                  <strong>{m.pctDatos}%</strong>
                                  <span>Cargaron datos · {m.datos}</span>
                                </li>
                                <li>
                                  <strong>{m.pctCap}%</strong>
                                  <span>Se capacitaron · {m.cap}</span>
                                </li>
                              </ul>
                              <p className="campana-lectura">{fraseDeEnvios(m, campana.canal)}</p>
                              <p className="panel-acciones">
                                <Link className="text-link" to={rutaEnApp('/panel/informe')}>
                                  Ver el informe del equipo
                                </Link>
                              </p>

                              <h3 className="campana-bloque-titulo">Personas y mensajes</h3>
                              <p className="nc-ayuda">
                                {campana.canal === 'email'
                                  ? 'Si a alguien no le llegó el correo, podés copiar el mensaje y mandárselo a mano.'
                                  : 'Copiá el mensaje de cada persona y mandáselo por ' + etiquetaCanal(campana.canal) + '. A quien no caiga, mandale después “lo hiciste bien”.'}
                                {m.faltan > 0 && ' A quien tocó el enlace y no terminó la explicación, mandásela con “Copiar la explicación”.'}
                              </p>
                              <ul className="enlaces-sim">
                                {evs.map((ev) => (
                                  <Envio
                                    key={ev.id}
                                    campana={campana}
                                    evento={ev}
                                    copiado={copiado}
                                    onCopiar={copiarYMarcar}
                                  />
                                ))}
                              </ul>
                            </>
                          )}

                          {confirmarBorrar === campana.id ? (
                            <div className="campana-borrar">
                              <p>
                                Se borra «{campana.nombre_campana}» y los clics de esta ronda. El
                                informe deja de contarlos. Esta acción no se deshace.
                              </p>
                              {errorBorrar ? (
                                <AvisoALaVista className="panel-error" role="alert">
                                  {errorBorrar}
                                </AvisoALaVista>
                              ) : null}
                              <div className="panel-acciones">
                                <button
                                  type="button"
                                  className="perfil-borrar"
                                  disabled={borrando === campana.id || envio?.id === campana.id}
                                  onClick={() => borrarCampana(campana.id)}
                                >
                                  {borrando === campana.id ? 'Borrando…' : 'Sí, borrar'}
                                </button>
                                <button
                                  type="button"
                                  className="panel-boton panel-boton-borde"
                                  disabled={borrando === campana.id}
                                  onClick={() => setConfirmarBorrar(null)}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="panel-boton panel-boton-borde"
                              disabled={envio?.id === campana.id}
                              onClick={() => {
                                setErrorBorrar(null)
                                setConfirmarBorrar(campana.id)
                              }}
                            >
                              Eliminar campaña
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  )
}

export default PanelCampanas
