import { extensionDe } from './tipoArchivo.js'

const NUMERO = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 })
const FOTOS = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' }
const FOTO_MAXIMA = 25_000_000
const ADENTRO_VISIBLES = 6
const ORDEN = { rojo: 0, amarillo: 1, gris: 2, verde: 3 }

export function pesoLegible(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1000) return `${bytes} bytes`
  if (bytes < 1_000_000) return `${NUMERO.format(Math.round(bytes / 100) / 10)} KB`
  return `${NUMERO.format(Math.round(bytes / 100_000) / 10)} MB`
}

export function partirNombre(nombre) {
  const limpio = String(nombre ?? '')
  const extension = extensionDe(limpio)
  const corte = extension ? limpio.toLowerCase().lastIndexOf(`.${extension}`) : -1
  return corte > 0 ? { base: limpio.slice(0, corte), final: limpio.slice(corte) } : { base: limpio, final: '' }
}

export function fotoParaVer(tipo, bytes) {
  const mime = FOTOS[tipo?.id]
  return mime && bytes?.length && bytes.length <= FOTO_MAXIMA ? new Blob([bytes], { type: mime }) : null
}

export function enlaceDeAntivirus(huella) {
  return /^[0-9a-f]{64}$/.test(huella ?? '') ? `https://www.virustotal.com/gui/file/${huella}` : null
}

export function adentroParaVer(adentro = []) {
  const ordenados = adentro.map((uno, indice) => ({ ...uno, indice })).sort((a, b) => (ORDEN[a.nivel] ?? 2) - (ORDEN[b.nivel] ?? 2) || a.indice - b.indice)
  return { visibles: ordenados.slice(0, ADENTRO_VISIBLES), faltan: Math.max(0, ordenados.length - ADENTRO_VISIBLES) }
}

export function vistaDeArchivo(resultado) {
  const { archivo } = resultado ?? {}
  if (!archivo) return null
  const { base, final } = partirNombre(archivo.nombre)
  const engana = Boolean(archivo.disfrazado && archivo.esperado && archivo.esperado !== archivo.tipo)
  return {
    base,
    final,
    clase: archivo.clase ?? 'otro',
    tipo: archivo.tipo,
    diceSer: engana ? archivo.esperado : '',
    peso: pesoLegible(archivo.tamano),
    ejecutable: Boolean(archivo.ejecutable),
    adentro: adentroParaVer(archivo.adentro),
    app: archivo.app?.paquete ? [archivo.app.paquete, archivo.app.version && `versión ${archivo.app.version}`].filter(Boolean).join(' · ') : '',
    antivirus: enlaceDeAntivirus(archivo.huella),
    huella: archivo.huella ?? '',
    foto: archivo.foto ?? null,
  }
}
