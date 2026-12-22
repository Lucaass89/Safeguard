export function destinoSafeLink(busqueda = '') {
  const parametros = new URLSearchParams(busqueda)
  const traido = (parametros.get('url') ?? parametros.get('texto') ?? '').trim().slice(0, 2048)
  if (!traido) return '/safelink'
  return `/safelink?compartido=${encodeURIComponent(traido)}`
}

export function destinoPanel(busqueda = '') {
  const traido = new URLSearchParams(busqueda).get('url')?.trim().slice(0, 2048)
  if (!traido) return '/panel'
  return `/panel?url=${encodeURIComponent(traido)}`
}
