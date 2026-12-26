import { copiarTexto } from './copiar.js'
import { versionApp } from './esAppNativa.js'

export const VERSION_QUE_GUARDA = 9
const LARGO_MAXIMO = 1_000_000
const ESPERA_BORRAR_MS = 60_000

export function comoGuardar(version) {
  if (!version) return 'bajar'
  return version >= VERSION_QUE_GUARDA ? 'app' : 'copiar'
}

export function direccionParaGuardar({ nombre, texto, tipo }) {
  const partes = { nombre, tipo: String(tipo).split(';')[0], texto }
  const consulta = Object.entries(partes)
    .map(([clave, valor]) => `${clave}=${encodeURIComponent(valor)}`)
    .join('&')
  return `safeguard://guardar?${consulta}`
}

function bajar({ nombre, texto, tipo }) {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), ESPERA_BORRAR_MS)
}

export async function guardarArchivo(archivo, { version = versionApp(), copiar = copiarTexto, abrir = (url) => window.location.assign(url) } = {}) {
  let forma = comoGuardar(version)
  if (forma === 'app') {
    const direccion = direccionParaGuardar(archivo)
    if (direccion.length <= LARGO_MAXIMO) {
      abrir(direccion)
      return 'guardado'
    }
    forma = 'copiar'
  }
  if (forma === 'copiar') return (await copiar(archivo.texto)) ? 'copiado' : 'fallo'
  bajar(archivo)
  return 'bajado'
}

export const AVISO_AL_GUARDAR = {
  copiado: 'Lo copiamos. Pegalo en una nota o en un correo para guardarlo.',
  fallo: 'No se pudo guardar desde la app. Entrá a SafeGuard en una compu y bajalo desde ahí.',
}
