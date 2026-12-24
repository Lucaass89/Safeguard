import {
  leerPersonas,
  limitePersonas,
  MIN_PERSONAS,
  MINIMO_CENTAVOS,
  PERSONAS_POR_DEFECTO,
  precioPhishguard,
  TRAMOS,
} from './precioPhishguard.js'

const DIA_MS = 86_400_000
const ZONA = 'America/Argentina/Buenos_Aires'
const FECHA = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, day: 'numeric', month: 'long', year: 'numeric' })
const DIA = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' })

export const DIAS_DE_AVISO = 7
export const DIAS_DEL_REFUERZO = 21
export const PERSONAS_DEL_MINIMO = Math.floor(MINIMO_CENTAVOS / TRAMOS[0].centavos)

function momento(valor) {
  return valor ? new Date(valor).getTime() : NaN
}

function diaDe(valor) {
  return Date.parse(`${DIA.format(valor)}T00:00:00Z`) / DIA_MS
}

export function fechaDelPlan(valor) {
  const cuando = momento(valor)
  return Number.isNaN(cuando) ? '' : FECHA.format(cuando)
}

export function vigenciaDelPlan(organizacion, ahora = Date.now()) {
  if (!organizacion) return null
  const hasta = momento(organizacion.plan_hasta)
  if (Number.isNaN(hasta)) return { estado: 'sin_fecha', piloto: false, fecha: '', dias: null }
  const dias = Math.max(0, diaDe(hasta) - diaDe(ahora))
  return {
    estado: hasta <= ahora ? 'terminado' : dias <= DIAS_DE_AVISO ? 'por_terminar' : 'vigente',
    piloto: organizacion.estado_suscripcion === 'prueba_gratis',
    fecha: FECHA.format(hasta),
    dias,
  }
}

function queEs(vigencia) {
  return vigencia.piloto ? 'piloto' : 'plan'
}

function cuando(dias) {
  if (dias === 0) return 'termina hoy'
  if (dias === 1) return 'termina mañana'
  return `termina en ${dias} días`
}

export function botonDePago(vigencia) {
  return vigencia?.piloto ? 'Pagar el primer mes' : 'Pagar otro mes'
}

export function estadoDelPlan(vigencia) {
  if (vigencia?.estado === 'vigente') {
    return {
      tono: 'verde',
      icono: 'bien',
      rotulo: vigencia.piloto ? 'Piloto gratis' : 'Plan activo',
      texto: `Hasta el ${vigencia.fecha}.`,
    }
  }
  if (vigencia?.estado === 'por_terminar') {
    const texto = cuando(vigencia.dias)
    return {
      tono: 'amarillo',
      icono: 'alerta',
      rotulo: `Tu ${queEs(vigencia)} ${texto}`,
      texto: `Es hasta el ${vigencia.fecha}. Si no pagás, las campañas quedan en pausa y no se borra nada.`,
    }
  }
  if (vigencia?.estado === 'terminado') {
    return {
      tono: 'amarillo',
      icono: 'alerta',
      rotulo: 'En pausa',
      texto: `Tu ${queEs(vigencia)} terminó el ${vigencia.fecha}. No se borró nada, pero no salen campañas ni refuerzos.`,
    }
  }
  return null
}

export function accionDelPlan(vigencia, plan) {
  if (vigencia?.estado === 'terminado') return { texto: botonDePago(vigencia), to: '/adquirir', principal: true }
  if (plan.lleno || plan.excede) {
    const personas = plan.lleno ? plan.activos + 1 : plan.sugerido
    return { texto: 'Ampliar el plan', to: `/adquirir?personas=${personas}`, principal: true }
  }
  if (!vigencia || vigencia.estado === 'sin_fecha') {
    return { texto: 'Cambiar la cantidad', to: `/adquirir?personas=${plan.sugerido}`, principal: false }
  }
  return { texto: botonDePago(vigencia), to: '/adquirir', principal: vigencia.estado === 'por_terminar' }
}

export function pausaDelPlan(vigencia) {
  if (vigencia?.estado !== 'terminado') return null
  return {
    titulo: 'Las campañas están en pausa',
    texto: `Tu ${queEs(vigencia)} terminó el ${vigencia.fecha}. No se borró nada: tu equipo, el tablero, los informes y las campañas que ya mandaste siguen acá.`,
    nota: 'Cuando quieras seguir, pagás un mes y retomás donde estabas. Nada se cobra solo.',
    boton: botonDePago(vigencia),
  }
}

export function notaDelRefuerzo(vigencia, canal = 'email') {
  const base =
    canal === 'email'
      ? 'A quien caiga le sale solo un refuerzo a las 3 semanas.'
      : 'A las 3 semanas te mandamos los mensajes del refuerzo para quienes hayan caído.'
  const alcanza = !vigencia || vigencia.estado === 'sin_fecha' || vigencia.dias >= DIAS_DEL_REFUERZO
  if (alcanza) return base
  return `${base} Tu ${queEs(vigencia)} termina antes, el ${vigencia.fecha}: para que salga, vas a tener que pagar un mes.`
}

export function pendienteDeVencimiento(vigencia) {
  if (vigencia?.estado !== 'terminado' && vigencia?.estado !== 'por_terminar') return null
  const termino = vigencia.estado === 'terminado'
  return {
    id: 'vencimiento',
    tono: termino || vigencia.dias <= 2 ? 'urgente' : 'normal',
    texto: termino
      ? `Tu ${queEs(vigencia)} terminó el ${vigencia.fecha} y las campañas están en pausa.`
      : `Tu ${queEs(vigencia)} ${cuando(vigencia.dias)}. Si no pagás, las campañas quedan en pausa.`,
    accion: botonDePago(vigencia),
    to: '/adquirir',
  }
}

export function personasMinimas(activas) {
  return Math.max(MIN_PERSONAS, Math.ceil((Number(activas) * 10 - 9) / 11) || MIN_PERSONAS)
}

export function faltanLugares(personas, activas) {
  if (!personas || activas <= limitePersonas(personas)) return null
  return {
    texto: `Tenés ${activas} personas activas y un plan de ${personas} cubre hasta ${limitePersonas(personas)}. Elegí ${personasMinimas(activas)} o más, o sacá del equipo a quienes ya no están.`,
    sugerido: activas,
  }
}

export function personasSugeridas({ contratadas = null, activas = 0, piloto = false } = {}) {
  const cupo = leerPersonas(contratadas) ?? PERSONAS_POR_DEFECTO
  const base = (piloto && activas > 0) || faltanLugares(cupo, activas) ? activas : cupo
  return Math.max(base, PERSONAS_DEL_MINIMO)
}

export function resumenDelPlan(vigencia, { contratadas = null, activas = 0 } = {}) {
  if (!vigencia) return ''
  const cupo = leerPersonas(contratadas) ?? PERSONAS_POR_DEFECTO
  const cubre = cupo === 1 ? '1 persona' : `${cupo} personas`
  const nombre = vigencia.piloto ? 'piloto gratis' : 'plan'
  const hoy = activas === 0 ? 'Todavía no cargaste a nadie.' : `Hoy tenés ${activas === 1 ? '1 activa' : `${activas} activas`}.`
  if (vigencia.estado === 'terminado') return `Tu ${nombre} era para ${cubre} y terminó el ${vigencia.fecha}. ${hoy}`
  return `Tu ${nombre} es para ${cubre}${vigencia.fecha ? `, hasta el ${vigencia.fecha}` : ''}. ${hoy}`
}

export function vigenciaConPago(ver, { contratadas = null, personas = null } = {}, ahora = Date.now()) {
  if (!ver) return null
  const hasta = fechaDelPlan(ver.con_pago)
  if (!hasta) return { titulo: 'Tu plan no tiene fecha de fin', texto: 'Este pago no la cambia: podés seguir sin pagar.' }
  const titulo = `Queda activo hasta el ${hasta}`
  if (!(momento(ver.hoy) > ahora)) return { titulo, texto: 'Son 30 días desde hoy.' }
  const antes = precioPhishguard(contratadas)?.totalUsd ?? 0
  const despues = precioPhishguard(personas)?.totalUsd ?? 0
  return {
    titulo,
    texto:
      antes > 0 && despues > antes
        ? 'Son 30 días más los que te quedan. Como el plan nuevo cuesta más, esos días se ajustan al precio nuevo.'
        : 'Son 30 días más los que te quedan.',
  }
}
