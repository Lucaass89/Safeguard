import { areasConPorcentaje, recienSalio, resumirEquipo, toco } from './tableroEquipo.js'

function porcentaje(parte, total) {
  return total > 0 ? Math.round((parte / total) * 100) : 0
}

function datosDeCampana(campana, eventos) {
  const propios = eventos.filter((evento) => evento.campana_id === campana.id)
  const recibieron = propios.length
  const tocaron = propios.filter(toco)
  const clics = tocaron.length
  return {
    id: campana.id,
    nombre: campana.nombre_campana || 'Simulación',
    canal: campana.canal || 'correo',
    fecha: campana.creado_en,
    esRefuerzo: Boolean(campana.es_refuerzo),
    recibieron,
    clics,
    datos: propios.filter((evento) => evento.ingreso_datos).length,
    capacitacion: tocaron.filter((evento) => evento.completo_capacitacion).length,
    porcentaje: porcentaje(clics, recibieron),
  }
}

export function campanasConDatos(tablero) {
  const eventos = tablero?.eventos ?? []
  return (tablero?.campanas ?? [])
    .map((campana) => datosDeCampana(campana, eventos))
    .filter((campana) => campana.recibieron > 0)
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
}

export function campanasHechas(tablero) {
  const conEventos = new Set((tablero?.eventos ?? []).map((evento) => evento.campana_id))
  return (tablero?.campanas ?? []).filter((campana) => !campana.es_refuerzo || conEventos.has(campana.id)).length
}

export function ultimaCampana(tablero, ahora = Date.now()) {
  const [ultima, anterior] = campanasConDatos(tablero)
  if (!ultima) return null
  return {
    ...ultima,
    diferencia: anterior ? ultima.porcentaje - anterior.porcentaje : null,
    reciente: recienSalio(ultima.fecha, ahora),
  }
}

export function areasParaReforzar(tablero, ahora = Date.now()) {
  const { porArea } = resumirEquipo(tablero?.empleados ?? [], tablero?.eventos ?? [], tablero?.campanas ?? [], ahora)
  return areasConPorcentaje(porArea)
}

export function pasosPhishguard(tablero) {
  const personas = tablero?.empleados?.length ?? 0
  const campanas = campanasHechas(tablero)
  const conDatos = campanasConDatos(tablero).length
  const peor = areasParaReforzar(tablero).find((area) => area.reforzar)
  return [
    {
      id: 'equipo',
      titulo: 'Cargá a tu equipo',
      detalle: personas === 1 ? '1 persona' : `${personas} personas`,
      hecho: personas > 0,
      to: '/panel/empresa',
    },
    {
      id: 'simulacion',
      titulo: 'Mandá una simulación',
      detalle: campanas === 1 ? '1 campaña' : `${campanas} campañas`,
      hecho: campanas > 0,
      to: '/panel/campanas',
    },
    {
      id: 'resultados',
      titulo: 'Mirá cómo les fue',
      detalle: conDatos > 0 ? 'Tablero al día' : 'Cuando salgan los correos',
      hecho: conDatos > 0,
      to: '/panel/tablero',
    },
    {
      id: 'refuerzo',
      titulo: peor ? 'Próximo: un refuerzo' : 'Próximo: otra simulación',
      detalle: peor ? `Para ${peor.area}` : 'En unas semanas, para ver si mejoran',
      hecho: false,
      to: '/panel/campanas',
      estado: peor ? { area: peor.area } : undefined,
    },
  ]
}

export function pasoActual(pasos) {
  return pasos.findIndex((paso) => !paso.hecho)
}

function fraseExplicacion({ clics, capacitacion }) {
  if (clics === 0) return ''
  if (clics === 1) return capacitacion === 1 ? 'Terminó la explicación.' : 'Todavía no terminó la explicación.'
  if (capacitacion === 0) return 'Todavía nadie terminó la explicación.'
  if (capacitacion === clics) return `Las ${clics} terminaron la explicación.`
  return `${capacitacion} de ${clics} ${capacitacion === 1 ? 'terminó' : 'terminaron'} la explicación.`
}

export function fraseCampana(ultima) {
  if (!ultima) return 'Todavía no salió ninguna simulación. Cargá a tu equipo y armá la primera campaña.'
  const personas = ultima.recibieron === 1 ? '1 persona' : `${ultima.recibieron} personas`
  const clic = ultima.clics === 1 ? 'tocó' : 'tocaron'
  const datos = ultima.datos === 0 ? 'nadie cargó datos' : ultima.datos === 1 ? '1 cargó datos' : `${ultima.datos} cargaron datos`
  return `En «${ultima.nombre}», ${ultima.clics} de ${personas} ${clic} el enlace y ${datos}. ${fraseExplicacion(ultima)}`.trim()
}

export function embudoCampana(campana) {
  if (!campana) return []
  const { recibieron, clics, datos, capacitacion } = campana
  const de = (valor) => porcentaje(valor, recibieron)
  return [
    {
      id: 'recibieron',
      etiqueta: 'Lo recibieron',
      valor: recibieron,
      ancho: recibieron > 0 ? 100 : 0,
      tono: 'base',
      detalle: recibieron === 1 ? '1 persona' : `${recibieron} personas`,
    },
    {
      id: 'clics',
      etiqueta: 'Tocaron el enlace',
      valor: clics,
      ancho: de(clics),
      tono: 'rojo',
      detalle: `${de(clics)} % de quienes lo recibieron`,
    },
    {
      id: 'datos',
      etiqueta: 'Cargaron datos',
      valor: datos,
      ancho: de(datos),
      tono: 'rojo',
      detalle: `${de(datos)} % de quienes lo recibieron`,
    },
    {
      id: 'explicacion',
      etiqueta: 'Terminaron la explicación',
      valor: capacitacion,
      ancho: de(capacitacion),
      tono: 'verde',
      detalle: clics === 0 ? 'Nadie tuvo que verla' : `${capacitacion} de ${clics} que ${clics === 1 ? 'tocó' : 'tocaron'} el enlace`,
    },
  ]
}

export function textoDiferencia(diferencia, reciente = false) {
  if (reciente) return { texto: 'Recién salió: todavía puede cambiar', tono: 'igual' }
  if (diferencia === null || diferencia === undefined) return null
  if (diferencia === 0) return { texto: 'Igual que la anterior', tono: 'igual' }
  const puntos = Math.abs(diferencia) === 1 ? '1 punto' : `${Math.abs(diferencia)} puntos`
  return diferencia < 0
    ? { texto: `${puntos} menos que la anterior`, tono: 'mejor' }
    : { texto: `${puntos} más que la anterior`, tono: 'peor' }
}

export function equipoDeHoy(campanas) {
  const [ultima, anterior] = (campanas ?? []).filter((campana) => campana.enviados > 0)
  if (!ultima) return null
  const actual = porcentaje(ultima.clics, ultima.enviados)
  return {
    ultima,
    porcentaje: actual,
    explicacion: fraseExplicacion({ clics: ultima.clics, capacitacion: ultima.capacitados }),
    cambio: textoDiferencia(anterior ? actual - porcentaje(anterior.clics, anterior.enviados) : null, ultima.reciente),
  }
}
