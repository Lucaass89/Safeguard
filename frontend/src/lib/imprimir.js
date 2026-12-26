import { versionApp } from './esAppNativa.js'

export const VERSION_QUE_IMPRIME = 9

export function puedeImprimir(version = versionApp()) {
  return !version || version >= VERSION_QUE_IMPRIME
}

export function imprimir({ version = versionApp(), ventana = window } = {}) {
  if (!puedeImprimir(version)) return false
  if (version) ventana.location.assign('safeguard://imprimir')
  else ventana.print()
  return true
}
