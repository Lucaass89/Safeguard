const FINAL = /(?:(?:\.\p{L}{2,3}){1,2}|\S{1,4})\s*$/u

export function partirFinal(texto) {
  const entero = String(texto ?? '')
  const corte = entero.search(FINAL)
  if (corte < 0) return [entero, '']
  return [entero.slice(0, corte), entero.slice(corte)]
}
