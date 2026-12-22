export function partirCifra(texto) {
  const coincide = String(texto ?? '').match(/^(\D*?)(\d{1,3}(?:\.\d{3})+|\d+)(\D*)$/)
  if (!coincide) return null
  const [, antes, numero, despues] = coincide
  return { antes, valor: Number(numero.replace(/\./g, '')), miles: numero.includes('.'), despues }
}

export function conMiles(valor) {
  return String(Math.max(0, Math.round(Number(valor) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function armarCifra(partes, valor) {
  const entero = Math.max(0, Math.round(Number(valor) || 0))
  const numero = partes.miles ? conMiles(entero) : String(entero)
  return `${partes.antes}${numero}${partes.despues}`
}
