export const EJEMPLOS_CAJA = [
  'un SMS que dice ser del banco…',
  'el WhatsApp de un número que no conocés…',
  'el enlace de una promo con cuotas…',
  'un correo de ARCA que te apura…',
  'el aviso de un paquete retenido…',
]

export const RITMO_EJEMPLOS = { escribir: 55, mostrar: 1800, borrar: 22, pausa: 450 }

export function duracionEjemplo(texto, ritmo = RITMO_EJEMPLOS) {
  const largo = [...texto].length
  return largo * ritmo.escribir + ritmo.mostrar + largo * ritmo.borrar + ritmo.pausa
}

export function ejemploEnMomento(ms, ejemplos = EJEMPLOS_CAJA, ritmo = RITMO_EJEMPLOS) {
  if (!ejemplos.length) return { indice: -1, texto: '' }
  const total = ejemplos.reduce((suma, texto) => suma + duracionEjemplo(texto, ritmo), 0)
  let resto = ((Math.floor(ms) % total) + total) % total
  for (const [indice, texto] of ejemplos.entries()) {
    const letras = [...texto]
    const escribir = letras.length * ritmo.escribir
    const borrar = letras.length * ritmo.borrar
    if (resto < escribir) return { indice, texto: letras.slice(0, Math.floor(resto / ritmo.escribir) + 1).join('') }
    resto -= escribir
    if (resto < ritmo.mostrar) return { indice, texto }
    resto -= ritmo.mostrar
    if (resto < borrar) return { indice, texto: letras.slice(0, letras.length - Math.floor(resto / ritmo.borrar) - 1).join('') }
    resto -= borrar
    if (resto < ritmo.pausa) return { indice, texto: '' }
    resto -= ritmo.pausa
  }
  return { indice: 0, texto: '' }
}
