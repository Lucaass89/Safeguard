export function claveDelHistorial(historial) {
  return historial?.state?.key ?? 'default'
}

export function queHacerAlLlegar({ previa = null, actual, alVolver, sinEstado = false, guardado, hayAncla }) {
  const mismaPagina = previa?.pathname === actual.pathname
  if (alVolver && sinEstado && mismaPagina) return 'nada'
  if (alVolver && guardado !== undefined) return 'lugar'
  if (alVolver) return hayAncla ? 'ancla' : 'nada'
  if (mismaPagina && previa.hash === actual.hash && previa.search !== actual.search) return 'nada'
  return hayAncla ? 'ancla' : 'arriba'
}
