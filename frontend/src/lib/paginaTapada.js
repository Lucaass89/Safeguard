const TITULO_DE_CONTROL =
  /^(?:just a moment|un momento|um momento|one moment,? please|please wait)(?:\.{3}|…)?$|^(?:attention required|checking your browser|ddos-guard|sucuri website firewall|access denied|access to this page has been denied|pardon our interruption|(?:human|bot) verification|robot check|(?:vercel )?security check(?:point)?|are you (?:a )?(?:human|robot)|verify(?:ing)? (?:that )?you are (?:a )?human|(?:verificaci[oó]n|comprobaci[oó]n) de seguridad)(?![\p{L}\p{N}])/iu

const NO_DEJA_ENTRAR = new Set([401, 403, 429, 451])

export function hayControl(datos) {
  return datos?.control === true || TITULO_DE_CONTROL.test(String(datos?.titulo ?? '').trim())
}

export function comoAbrio(datos) {
  if (!datos || datos.fallo) return null
  if (datos.formulario_clave || datos.formulario_tarjeta || datos.pide_codigo || datos.pide_documento || datos.pega_orden) return null
  if (hayControl(datos) || NO_DEJA_ENTRAR.has(datos.estado)) return 'frenada'
  return datos.estado >= 400 ? 'caida' : null
}
