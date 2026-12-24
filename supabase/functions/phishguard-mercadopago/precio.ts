type Tramo = { hasta: number; centavos: number }

const TRAMOS: Tramo[] = [
  { hasta: 100, centavos: 118 },
  { hasta: 300, centavos: 100 },
  { hasta: 600, centavos: 83 },
  { hasta: Infinity, centavos: 65 },
]

const MINIMO_CENTAVOS = 2942

const TRAMOS_ANTERIORES: Tramo[] = [
  { hasta: 100, centavos: 100 },
  { hasta: 300, centavos: 85 },
  { hasta: 600, centavos: 70 },
  { hasta: Infinity, centavos: 55 },
]

const MINIMO_ANTERIOR_CENTAVOS = 2500
const PESOS_POR_DOLAR = 1690
const PESOS_POR_DOLAR_ANTERIOR = 1500
const MAX_PERSONAS = 10000

export const PRECIO_ANTERIOR = 37500
export const PERSONAS_PRECIO_ANTERIOR = 25

export function leerPersonas(valor: unknown): number | null {
  const texto = String(valor ?? '').trim()
  if (!/^\d{1,6}$/.test(texto)) return null
  const numero = Number(texto)
  if (numero < 1 || numero > MAX_PERSONAS) return null
  return numero
}

function pesosSegun(tramos: Tramo[], minimo: number, personas: number, cambio = PESOS_POR_DOLAR): number {
  const tramo = tramos.find((t) => personas <= t.hasta) ?? tramos[tramos.length - 1]
  const totalCentavos = Math.max(personas * tramo.centavos, minimo)
  return Math.round((totalCentavos * cambio) / 100)
}

export function precioPesos(personas: number): number {
  return pesosSegun(TRAMOS, MINIMO_CENTAVOS, personas)
}

export function limitePersonas(contratadas: number): number {
  return Math.floor((contratadas * 11 + 9) / 10)
}

export function montosAceptados(personas: number): number[] {
  return [
    precioPesos(personas),
    pesosSegun(TRAMOS, MINIMO_CENTAVOS, personas, PESOS_POR_DOLAR_ANTERIOR),
    pesosSegun(TRAMOS_ANTERIORES, MINIMO_ANTERIOR_CENTAVOS, personas, PESOS_POR_DOLAR_ANTERIOR),
  ]
}

export function referencia(usuarioId: string, personas: number): string {
  return `${usuarioId}|${personas}`
}

export function personasDeReferencia(valor: unknown, usuarioId: string): number | null {
  if (typeof valor !== 'string') return null
  if (valor === usuarioId) return PERSONAS_PRECIO_ANTERIOR
  const [id, cantidad, ...resto] = valor.split('|')
  if (id !== usuarioId || resto.length) return null
  return leerPersonas(cantidad)
}
