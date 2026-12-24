import { pendienteDeVencimiento, vigenciaDelPlan } from './planPhishguard.js'
import { ultimaCampana } from './resumenPhishguard.js'
import { resumirEquipo } from './tableroEquipo.js'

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

function pendienteDeExplicacion({ empleados, eventos = [], campanas = [] }, ahora) {
  const faltan = resumirEquipo(empleados, eventos, campanas, ahora).porPersona.filter((persona) => persona.falta)
  if (faltan.length === 0) return null
  const una = faltan.length === 1
  return {
    id: 'explicacion',
    tono: faltan.some((persona) => persona.resultado === 'cayo') ? 'urgente' : 'normal',
    texto: `${plural(faltan.length, 'persona tocó', 'personas tocaron')} el enlace y no ${una ? 'terminó' : 'terminaron'} la explicación.`,
    accion: una ? 'Ver quién es' : 'Ver quiénes son',
    to: '/panel/tablero',
    estado: { filtro: 'falta' },
  }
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
  const vigencia = vigenciaDelPlan(tablero.organizacion, ahora)
  const enPausa = vigencia?.estado === 'terminado'
  const vencimiento = pendienteDeVencimiento(vigencia)
  const lista = vencimiento ? [vencimiento] : []
  const personas = tablero.empleados?.length ?? 0
  if (personas === 0) {
    if (enPausa) return lista
    return [
      {
        id: 'equipo',
        tono: 'urgente',
        texto: 'Todavía no cargaste a tu equipo.',
        accion: 'Cargar personas',
        to: '/panel/empresa',
      },
      ...lista,
    ]
  }

  const ultima = ultimaCampana(tablero, ahora)
  if (!ultima && !enPausa) {
    lista.push({
      id: 'primera',
      tono: 'urgente',
      texto: 'Tu equipo está cargado y todavía no salió ninguna simulación.',
      accion: 'Armar la primera',
      to: '/panel/campanas',
    })
  } else if (ultima) {
    const deExplicacion = pendienteDeExplicacion(tablero, ahora)
    if (deExplicacion) lista.push(deExplicacion)
    const dias = Math.floor((ahora - new Date(ultima.fecha).getTime()) / DIA_MS)
    if (dias >= DIAS_SIN_CAMPANA && !enPausa) {
      lista.push({
        id: 'otra',
        tono: 'normal',
        texto: `Hace ${dias} días que no sale una simulación nueva.`,
        accion: 'Armar otra',
        to: '/panel/campanas',
      })
    }
  }

  const delPlan = enPausa ? null : pendienteDelPlan(plan)
  if (delPlan) lista.push(delPlan)
  const urgencia = (item) => (item.tono === 'urgente' ? 0 : 1)
  return lista.sort((a, b) => urgencia(a) - urgencia(b)).slice(0, MAX_PENDIENTES)
}
