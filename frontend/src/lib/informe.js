import { soloCerradas } from './tableroEquipo.js'

const ZONA = 'America/Argentina/Buenos_Aires'

function partes(fecha) {
  const formato = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONA })
  const valores = Object.fromEntries(formato.formatToParts(new Date(fecha)).map((parte) => [parte.type, parte.value]))
  return { dia: valores.day, mes: valores.month, anio: valores.year }
}

export function fechaLarga(fecha) {
  const { dia, mes, anio } = partes(fecha)
  return `${dia} de ${mes} de ${anio}`
}

export function textoPeriodo(desde, hasta) {
  if (!desde) return ''
  const inicio = partes(desde)
  const fin = partes(hasta ?? desde)
  if (inicio.dia === fin.dia && inicio.mes === fin.mes && inicio.anio === fin.anio) return fechaLarga(desde)
  if (inicio.anio === fin.anio) return `Del ${inicio.dia} de ${inicio.mes} al ${fin.dia} de ${fin.mes} de ${fin.anio}`
  return `Del ${fechaLarga(desde)} al ${fechaLarga(hasta)}`
}

export function periodoDelInforme(evolucion) {
  if (!evolucion?.length) return ''
  return textoPeriodo(evolucion[0].fecha, evolucion[evolucion.length - 1].fecha)
}

export function resumenDelInforme(evolucion, ahora = Date.now()) {
  if (!evolucion?.length) return 'Todavía no hay campañas con resultados.'
  const cerradas = soloCerradas(evolucion, ahora)
  if (cerradas.length === 0) return 'La primera campaña recién salió: todavía puede cambiar.'
  const primera = cerradas[0]
  const ultima = cerradas[cerradas.length - 1]
  if (cerradas.length === 1) return `En la primera campaña, ${primera.porcentaje} % tocó el enlace.`
  const tramo = `de ${primera.porcentaje} % a ${ultima.porcentaje} % en ${cerradas.length} campañas`
  if (ultima.porcentaje < primera.porcentaje) return `El equipo cae cada vez menos: pasó ${tramo}.`
  if (ultima.porcentaje > primera.porcentaje) return `Cae más gente que al principio: pasó ${tramo}. Conviene reforzar.`
  return `Se mantiene igual que en la primera campaña: ${ultima.porcentaje} % en ${cerradas.length} campañas.`
}

export function cantidadCampanas(evolucion) {
  const total = evolucion?.length ?? 0
  return total === 1 ? '1 campaña' : `${total} campañas`
}

export function letraDelNombre(nombre) {
  const letras = [...String(nombre ?? '')]
  const mayusculas = letras.filter((letra) => letra !== letra.toLowerCase()).length
  return Math.round(Math.min(52, Math.max(32, 71 - (letras.length + mayusculas * 0.3) * 0.45)))
}
