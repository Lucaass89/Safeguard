const IMPORTACION =
  /\bimport\s*(?:[\w$*{}\s,]+?\s*from\s*)?['"]([^'"]+)['"]|\bexport\s*(?:\*(?:\s+as\s+[\w$]+)?|\{[^}]*\})\s*from\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/g

const EXTENSIONES = ['', '.js', '.jsx', '/index.js', '/index.jsx']

export function importacionesDe(codigo) {
  return [...codigo.matchAll(IMPORTACION)].map((m) => m[1] ?? m[2] ?? m[3]).filter((ruta) => ruta.startsWith('.'))
}

function unir(carpeta, relativa) {
  const partes = carpeta.split('/').filter(Boolean)
  for (const parte of relativa.split('/')) {
    if (parte === '..') partes.pop()
    else if (parte !== '.' && parte !== '') partes.push(parte)
  }
  return partes.join('/')
}

function carpetaDe(ruta) {
  return ruta.split('/').slice(0, -1).join('/')
}

export function estilosEnOrden(entrada, { leer, existe }) {
  const vistos = new Set()
  const estilos = []
  const pendientes = [entrada]
  const visitar = (ruta) => {
    if (vistos.has(ruta)) return
    vistos.add(ruta)
    if (ruta.endsWith('.css')) {
      estilos.push(ruta)
      return
    }
    for (const relativa of importacionesDe(leer(ruta))) {
      const base = unir(carpetaDe(ruta), relativa)
      const destino = EXTENSIONES.map((extension) => base + extension).find(existe)
      if (destino && /\.(css|jsx?)$/.test(destino)) visitar(destino)
    }
  }
  while (pendientes.length) visitar(pendientes.shift())
  return estilos
}

export function archivoDeEstilos(estilos, carpeta) {
  return estilos.map((ruta) => `import './${ruta.slice(carpeta.length + 1)}'\n`).join('')
}
