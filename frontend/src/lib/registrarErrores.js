import { crearAvisador, fetchConAviso, textoDelError } from './avisoErrores.js'

const base = import.meta.env.VITE_SUPABASE_URL
const pedir = (...datos) => fetch(...datos)

export const avisarError = crearAvisador({
  base,
  clave: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  sitio: window.location.hostname,
  ruta: () => window.location.pathname,
  agente: navigator.userAgent,
  enviar: pedir,
})

export const pedirConAviso = fetchConAviso(pedir, avisarError, base)

export function escucharErrores() {
  window.addEventListener('error', (evento) => {
    if (evento.filename && !evento.filename.startsWith(window.location.origin)) return
    if (evento.error || evento.message) avisarError('navegador', evento.error ? textoDelError(evento.error) : evento.message)
  })
  window.addEventListener('unhandledrejection', (evento) => {
    if (evento.reason instanceof Error) avisarError('navegador', textoDelError(evento.reason))
  })
}
