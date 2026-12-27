const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function normalizarCodigo(texto) {
  return String(texto ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
}

export function codigoValido(texto) {
  const limpio = normalizarCodigo(texto)
  return limpio.length === 6 && [...limpio].every((letra) => ALFABETO.includes(letra))
}

export function formatoCodigo(texto) {
  const limpio = normalizarCodigo(texto)
  return limpio.length > 3 ? `${limpio.slice(0, 3)}-${limpio.slice(3)}` : limpio
}

export function minutosRestantes(vence, ahora = new Date()) {
  const diferencia = new Date(vence) - ahora
  return diferencia > 0 ? Math.ceil(diferencia / 60000) : 0
}

export function nuevoCuidador(antes, despues) {
  if (!antes) return null
  const conocidos = new Set(antes.filter((vinculo) => vinculo.rol === 'me_cuida').map((vinculo) => vinculo.otro_id))
  return (despues ?? []).find((vinculo) => vinculo.rol === 'me_cuida' && !conocidos.has(vinculo.otro_id)) ?? null
}

export function avisoDeCuidador(vinculo) {
  return `Listo: ahora te cuida ${vinculo.nombre || 'esa persona'}. Si revisás algo peligroso, le avisamos al celular.`
}

export function preguntaAlQuitar(vinculo) {
  const nombre = vinculo.nombre || 'esta persona'
  const volver = 'Para volver a vincularse hace falta un código nuevo.'
  return vinculo.rol === 'cuido'
    ? { titulo: `¿Dejar de cuidar a ${nombre}?`, texto: `No te vamos a avisar más si revisa algo peligroso. ${volver}` }
    : { titulo: `¿Quitar a ${nombre}?`, texto: `No le vamos a avisar más si revisás algo peligroso. ${volver}` }
}

export function textoVinculo(vinculo) {
  const nombre = vinculo.nombre || 'Alguien'
  return vinculo.rol === 'cuido'
    ? `Te avisamos si ${nombre} revisa algo peligroso.`
    : `${nombre} recibe un aviso si revisás algo peligroso.`
}
