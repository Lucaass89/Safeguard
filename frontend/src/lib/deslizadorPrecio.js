import { formatoPesos, formatoTarifa, formatoUsd, leerPersonas, MIN_PERSONAS, MINIMO_USD, TRAMOS } from './precioPhishguard.js'

export const TOPE_DESLIZADOR = 2000
export const PASOS_POR_TRAMO = 100
export const MAX_DESLIZADOR = TRAMOS.length * PASOS_POR_TRAMO

function tramosDelDeslizador() {
  return TRAMOS.map((tramo, indice) => ({
    inicio: indice === 0 ? 0 : TRAMOS[indice - 1].hasta,
    fin: Number.isFinite(tramo.hasta) ? tramo.hasta : TOPE_DESLIZADOR,
  }))
}

export function personasDelDeslizador(posicion) {
  const pos = Math.min(Math.max(Math.round(Number(posicion) || 0), 1), MAX_DESLIZADOR)
  const indice = Math.min(Math.floor((pos - 1) / PASOS_POR_TRAMO), TRAMOS.length - 1)
  const { inicio, fin } = tramosDelDeslizador()[indice]
  const avance = pos - indice * PASOS_POR_TRAMO
  return Math.max(MIN_PERSONAS, Math.round(inicio + (avance * (fin - inicio)) / PASOS_POR_TRAMO))
}

export function deslizadorDePersonas(personas) {
  const cantidad = leerPersonas(personas)
  if (cantidad === null) return 1
  const tramos = tramosDelDeslizador()
  const indice = tramos.findIndex(({ fin }) => cantidad <= fin)
  if (indice === -1) return MAX_DESLIZADOR
  const { inicio, fin } = tramos[indice]
  return Math.round(indice * PASOS_POR_TRAMO + ((cantidad - inicio) * PASOS_POR_TRAMO) / (fin - inicio))
}

export function avanceDelDeslizador(posicion) {
  const pos = Math.min(Math.max(Number(posicion) || 1, 1), MAX_DESLIZADOR)
  return Math.round(((pos - 1) / (MAX_DESLIZADOR - 1)) * 1000) / 10
}

export function rangoDeTramo(tramo) {
  if (!Number.isFinite(tramo.hasta)) return `Más de ${(tramo.desde - 1).toLocaleString('es-AR')}`
  return `${tramo.desde.toLocaleString('es-AR')} a ${tramo.hasta.toLocaleString('es-AR')}`
}

export function escalonesDePrecio(tramos = TRAMOS) {
  const maximo = Math.max(...tramos.map((tramo) => tramo.centavos))
  return tramos.map((tramo) => ({
    tramo,
    rango: rangoDeTramo(tramo),
    tarifa: formatoTarifa(tramo.centavos),
    alto: Math.round((tramo.centavos / maximo) * 100),
  }))
}

export function marcasDelDeslizador() {
  const finales = tramosDelDeslizador().map(({ fin }) => fin)
  return [MIN_PERSONAS, ...finales].map((valor, indice) => {
    const texto = valor.toLocaleString('es-AR')
    return indice === finales.length ? `${texto}+` : texto
  })
}

export function partesDelPrecio(precio) {
  if (!precio) return null
  return {
    moneda: 'USD',
    cifra: formatoTarifa(Math.round(precio.totalUsd * 100)),
    pesos: formatoPesos(precio.totalPesos),
    porPersona: formatoTarifa(precio.tramo.centavos),
  }
}

export function cantidadDePersonas(personas) {
  const numero = Number(personas) || 0
  return `${numero.toLocaleString('es-AR')} ${numero === 1 ? 'persona' : 'personas'}`
}

export function detalleDelPrecio(precio) {
  if (!precio) return ''
  if (precio.aplicaMinimo) {
    return `Con ${cantidadDePersonas(precio.personas)} se cobra el mínimo de ${formatoUsd(MINIMO_USD)} por mes.`
  }
  return `${cantidadDePersonas(precio.personas)} × USD ${formatoTarifa(precio.tramo.centavos)}.`
}
