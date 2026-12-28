import { enlaceCorreo } from './contacto.js'

export const SIN_APROBAR = 'Su dominio no está aprobado para tu empresa.'

const EN_EL_PEDIDO = 30

function lista(valor) {
  return Array.isArray(valor) ? valor.filter((uno) => typeof uno === 'string' && uno) : null
}

export function aprobadosDe(organizacion) {
  const dominios = lista(organizacion?.dominios_aprobados)
  const correos = lista(organizacion?.correos_aprobados)
  return dominios && correos ? { dominios, correos } : null
}

export function estaAprobado(correo, aprobados) {
  if (!aprobados) return true
  const limpio = String(correo ?? '').toLowerCase()
  return aprobados.dominios.includes(limpio.slice(limpio.lastIndexOf('@') + 1)) || aprobados.correos.includes(limpio)
}

export function aprobadoUnoPorUno(correo, aprobados) {
  return Boolean(aprobados) && estaAprobado(correo, aprobados) && !estaAprobado(correo, { ...aprobados, correos: [] })
}

export function noSePuedeSumar(correo) {
  return `No podemos sumar a ${correo}: su dominio no está aprobado para tu empresa. Si trabaja con ustedes, escribinos y lo aprobamos.`
}

export function pedidoDeAprobacion({ empresa, cuenta }, correos = []) {
  const elegidos = [...new Set(correos)]
  const resto = elegidos.length - EN_EL_PEDIDO
  return enlaceCorreo(
    `Aprobar correos para ${empresa}`,
    undefined,
    [
      `Hola, somos ${empresa}. Queremos sumar a PhishGuard a personas con ${elegidos.length > 0 ? 'estos correos' : 'correos de'}:`,
      '',
      ...elegidos.slice(0, EN_EL_PEDIDO),
      ...(resto > 0 ? [`y ${resto} más.`] : []),
      '',
      `Administra la cuenta: ${cuenta}`,
    ].join('\n'),
  )
}
