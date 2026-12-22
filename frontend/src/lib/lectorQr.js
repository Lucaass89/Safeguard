import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

const OPCIONES = {
  formats: ['QRCode'],
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  tryDownscale: true,
  maxNumberOfSymbols: 4,
}

let modulo = null

function cargar() {
  modulo ??= import('zxing-wasm/reader')
    .then(async (zxing) => {
      await zxing.prepareZXingModule({
        overrides: {
          locateFile: (ruta, prefijo) => (ruta.endsWith('.wasm') ? wasmUrl : prefijo + ruta),
        },
        fireImmediately: true,
      })
      return zxing
    })
    .catch((error) => {
      modulo = null
      throw error
    })
  return modulo
}

export function prepararLector() {
  return cargar().then(() => true)
}

const areaDe = ({ position: p }) => Math.abs((p.topRight.x - p.topLeft.x) * (p.bottomLeft.y - p.topLeft.y))

async function leerValidas(fuente) {
  const zxing = await cargar()
  const lecturas = await zxing.readBarcodes(fuente, OPCIONES)
  return lecturas.filter((lectura) => lectura.isValid && lectura.text).sort((a, b) => areaDe(b) - areaDe(a))
}

export async function leerCodigosConLugar(pixeles) {
  const { width: ancho, height: alto } = pixeles
  return (await leerValidas(pixeles)).map(({ text, position: p }) => {
    const xs = [p.topLeft.x, p.topRight.x, p.bottomLeft.x, p.bottomRight.x]
    const ys = [p.topLeft.y, p.topRight.y, p.bottomLeft.y, p.bottomRight.y]
    const x = Math.max(0, Math.min(...xs) / ancho)
    const y = Math.max(0, Math.min(...ys) / alto)
    return { texto: text, x, y, w: Math.min(1, Math.max(...xs) / ancho) - x, h: Math.min(1, Math.max(...ys) / alto) - y }
  })
}
