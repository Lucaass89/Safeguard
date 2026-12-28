const NO_ENTRA_EN_LA_BASE = /[\u0000\p{Cs}]/gu

export function textoGuardable(texto) {
  return String(texto ?? '').replace(NO_ENTRA_EN_LA_BASE, '')
}
