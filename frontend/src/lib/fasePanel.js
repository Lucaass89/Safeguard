export function fasePedida({ elegir = false, busqueda = '' } = {}) {
  if (elegir) return 'elegir'
  const parametros = new URLSearchParams(busqueda)
  const app = parametros.get('app')
  if (app === 'safelink' || app === 'phishguard') return app
  if (parametros.get('url')) return 'safelink'
  return null
}

export function fasePanel(elegida, acceso) {
  if (acceso === false) return 'safelink'
  if (elegida === 'elegir' && acceso !== true) return null
  if (elegida) return elegida
  if (acceso === true) return 'phishguard'
  return null
}
