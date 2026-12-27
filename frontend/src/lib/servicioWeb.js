import { versionApp } from './esAppNativa.js'

export const SERVICIO = '/sw.js'

export async function prepararServicioWeb({ navegador = navigator, enApp = versionApp() > 0 } = {}) {
  try {
    const servicio = navegador.serviceWorker
    if (!servicio) return
    if (!enApp) {
      await servicio.register(SERVICIO)
      return
    }
    const registrados = await servicio.getRegistrations()
    await Promise.all(registrados.map((registro) => registro.unregister()))
  } catch {
    return
  }
}
