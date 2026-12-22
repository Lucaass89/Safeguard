const RECURSOS = import.meta.glob(['../../node_modules/pdfjs-dist/wasm/*.wasm', '!**/quickjs*', '../../node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}'], {
  query: '?url',
  import: 'default',
})

class Recursos {
  async fetch({ filename }) {
    const ruta = Object.keys(RECURSOS).find((una) => una.endsWith(`/${filename}`))
    if (!ruta) throw new Error(`No está ${filename}`)
    const respuesta = await fetch(await RECURSOS[ruta]())
    if (!respuesta.ok) throw new Error(`No se pudo bajar ${filename}`)
    return new Uint8Array(await respuesta.arrayBuffer())
  }
}

let cargado = null

export function cargarPdfjs() {
  cargado ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
    .then(([pdfjs, trabajador]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = trabajador.default
      return pdfjs
    })
    .catch((error) => {
      cargado = null
      throw error
    })
  return cargado
}

export const OPCIONES_PDFJS = { BinaryDataFactory: Recursos, enableXfa: false, disableAutoFetch: true, isOffscreenCanvasSupported: false }

const ANCHO_DIBUJO = 1000
const ALTO_MAXIMO = 2200

export async function dibujarPagina(pagina) {
  const natural = pagina.getViewport({ scale: 1 })
  const escala = Math.min(ANCHO_DIBUJO / natural.width, ALTO_MAXIMO / natural.height)
  const vista = pagina.getViewport({ scale: escala })
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.max(1, Math.floor(vista.width))
  lienzo.height = Math.max(1, Math.floor(vista.height))
  await pagina.render({ canvas: lienzo, viewport: vista }).promise
  const contexto = lienzo.getContext('2d', { willReadFrequently: true })
  const pixeles = contexto.getImageData(0, 0, lienzo.width, lienzo.height)
  const imagen = lienzo.toDataURL('image/jpeg', 0.82)
  lienzo.width = 0
  lienzo.height = 0
  return { imagen, pixeles }
}
