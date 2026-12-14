import { campanasConDatos, ultimaCampana } from './resumenPhishguard.js'

const DIA_MS = 86_400_000
export const DIAS_SIN_CAMPANA = 30
export const MAX_PENDIENTES = 3

export function fasePedida({ elegir = false, busqueda = '' } = {}) {
  if (elegir) return 'elegir'
  const parametros = new URLSearchParams(busqueda)
  const app = parametros.get('app')
  if (app === 'safelink' || app === 'phishguard') return app
  if (parametros.get('url')) return 'safelink'
  return null
}

export function fasePanel(elegida, acceso) {
  if (acceso === false) return 'safelink'
  if (elegida === 'elegir' && acceso !== true) return null
  if (elegida) return elegida
  if (acceso === true) return 'phishguard'
  return null
}

function plural(cantidad, singular, varias) {
  return cantidad === 1 ? `1 ${singular}` : `${cantidad} ${varias}`
}

function sinTerminar(tablero, campanaId) {
  const personas = new Set()
  for (const evento of tablero?.eventos ?? []) {
    if (evento.campana_id === campanaId && evento.hizo_clic && !evento.completo_capacitacion) {
      personas.add(evento.empleado_id)
    }
  }
  return personas.size
}

function pendienteDelPlan(plan) {
  if (!plan || plan.porDefecto) return null
  if (plan.excede) {
    return {
      id: 'plan',
      tono: 'urgente',
      texto: `Tenés ${plural(plan.activos, 'persona activa', 'personas activas')} y el plan cubre ${plan.contratados}.`,
      accion: 'Ver el plan',
      to: '/panel/empresa',
    }
  }
  const libres = plan.contratados - plan.activos
  if (libres > 3) return null
  return {
    id: 'plan',
    tono: 'normal',
    texto: libres === 0 ? 'Usaste todos los lugares del plan.' : `Te ${libres === 1 ? 'queda 1 lugar' : `quedan ${libres} lugares`} en el plan.`,
    accion: 'Ver el plan',
    to: '/panel/empresa',
  }
}

export function pendientesPhishguard(tablero, plan = null, ahora = Date.now()) {
  if (!tablero) return []
  const personas = tablero.empleados?.length ?? 0
  if (personas === 0) {
    return [
      {
        id: 'equipo',
        tono: 'urgente',
        texto: 'Todavía no cargaste a tu equipo.',
        accion: 'Cargar personas',
        to: '/panel/empresa',
      },
    ]
  }

  const lista = []
  if ((tablero.campanas?.length ?? 0) === 0 || campanasConDatos(tablero).length === 0) {
    lista.push({
      id: 'primera',
      tono: 'urgente',
      texto: 'Tu equipo está cargado y todavía no salió ninguna simulación.',
      accion: 'Armar la primera',
      to: '/panel/campanas',
    })
  } else {
    const ultima = ultimaCampana(tablero)
    const faltan = sinTerminar(tablero, ultima.id)
    if (faltan > 0) {
      lista.push({
        id: 'explicacion',
        tono: 'urgente',
        texto: `En «${ultima.nombre}», ${plural(faltan, 'persona tocó', 'personas tocaron')} el enlace y no ${faltan === 1 ? 'terminó' : 'terminaron'} la explicación.`,
        accion: 'Ver quiénes',
        to: '/panel/tablero',
      })
    }
    const dias = Math.floor((ahora - new Date(ultima.fecha).getTime()) / DIA_MS)
    if (dias >= DIAS_SIN_CAMPANA) {
      lista.push({
        id: 'otra',
        tono: 'normal',
        texto: `Hace ${dias} días que no sale una simulación nueva.`,
        accion: 'Armar otra',
        to: '/panel/campanas',
      })
    }
  }

  const delPlan = pendienteDelPlan(plan)
  if (delPlan) lista.push(delPlan)
  const urgencia = (item) => (item.tono === 'urgente' ? 0 : 1)
  return lista.sort((a, b) => urgencia(a) - urgencia(b)).slice(0, MAX_PENDIENTES)
}
