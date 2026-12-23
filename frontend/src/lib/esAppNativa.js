const MARCA = 'SafeGuardApp'

const RUTAS_APP = {
  '/panel': '/',
  '/panel?app=safelink': '/safelink',
  '/panel?app=phishguard': '/phishguard',
  '/revisar': '/safelink/enlaces',
  '/revisar/qr': '/safelink/qr',
  '/panel/historial': '/safelink',
  '/panel/enlaces': '/safelink/enlaces',
  '/panel/whatsapp': '/safelink/whatsapp',
  '/panel/pdf': '/safelink/pdf',
  '/panel/correo': '/safelink/correo',
  '/panel/qr': '/safelink/qr',
  '/panel/empresa': '/phishguard/empresa',
  '/panel/campanas': '/phishguard/campanas',
  '/panel/tablero': '/phishguard/tablero',
  '/panel/informe': '/phishguard/informe',
  '/panel/perfil': '/perfil',
}

export function esAppNativa() {
  if (navigator.userAgent.includes(MARCA)) return true
  if (navigator.standalone === true) return true
  return window.matchMedia('(display-mode: standalone)').matches
}

export function versionApp() {
  const hallada = navigator.userAgent.match(new RegExp(`${MARCA}(?:/(\\d+))?`))
  if (!hallada) return 0
  return Number(hallada[1] ?? 1)
}

export function rutaEnApp(to) {
  if (!esAppNativa()) return to
  return RUTAS_APP[to] ?? to
}

export function destinoTrasIngreso(to) {
  if (!esAppNativa()) return to
  if (typeof to !== 'string' || !to.startsWith('/')) return '/'

  const hashAt = to.indexOf('#')
  const hash = hashAt >= 0 ? to.slice(hashAt) : ''
  const sinHash = hashAt >= 0 ? to.slice(0, hashAt) : to
  const queryAt = sinHash.indexOf('?')
  const path = queryAt >= 0 ? sinHash.slice(0, queryAt) : sinHash
  const query = queryAt >= 0 ? sinHash.slice(queryAt) : ''

  const conQuery = rutaEnApp(`${path}${query}`)
  if (conQuery !== `${path}${query}`) return `${conQuery}${hash}`

  const solo = rutaEnApp(path)
  if (solo !== path) return `${solo}${query}${hash}`

  if (path === '/panel' || path.startsWith('/panel/')) return `/${hash}`
  return to
}
