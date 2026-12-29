import { fasePanel, fasePedida } from './fasePanel.js'

const DE_PHISHGUARD = {
  id: 'phishguard',
  nombre: 'PhishGuard',
  secciones: [
    { id: 'resumen', texto: 'Resumen', to: '/panel?app=phishguard' },
    { id: 'campanas', texto: 'Campañas', to: '/panel/campanas' },
    { id: 'tablero', texto: 'Tablero', to: '/panel/tablero' },
    { id: 'informe', texto: 'Informe', to: '/panel/informe' },
    { id: 'empresa', texto: 'Tu empresa', to: '/panel/empresa' },
  ],
}

const DE_SAFELINK = {
  id: 'safelink',
  nombre: 'SafeLink',
  secciones: [
    { id: 'revisar', texto: 'Revisar', to: '/revisar' },
    { id: 'qr', texto: 'Leer un QR', to: '/revisar/qr' },
    { id: 'historial', texto: 'Historial', to: '/panel/historial' },
  ],
}

const DE_RUTA = new Map(
  [DE_PHISHGUARD, DE_SAFELINK].flatMap((grupo) => grupo.secciones).filter((seccion) => !seccion.to.includes('?')).map((seccion) => [seccion.to, seccion.id]),
)

export function gruposDelMenu(acceso) {
  return acceso === true ? [DE_PHISHGUARD, DE_SAFELINK] : [DE_SAFELINK]
}

export function seccionActual({ pathname = '', search = '', elegir = false } = {}, acceso = null) {
  const ruta = pathname.replace(/\/+$/, '')
  if (ruta !== '/panel') return DE_RUTA.get(ruta) ?? null
  const fase = fasePanel(fasePedida({ elegir, busqueda: search }), acceso)
  if (fase === 'phishguard') return acceso === true ? 'resumen' : null
  return fase === 'safelink' ? 'revisar' : null
}

export function empiezaDeNuevo(pathname = '') {
  const ruta = pathname.replace(/\/+$/, '')
  return DE_SAFELINK.secciones.some((seccion) => seccion.to === ruta)
}

export function corrimientoPara({ izquierda, ancho, visible, total }) {
  const ideal = izquierda - (visible - ancho) / 2
  return Math.max(0, Math.min(ideal, Math.max(0, total - visible)))
}
