import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, parseAst } from 'vite'
import { recortarVariantes, variantesDeIconos } from './src/lib/variantesIconos.js'

const SRC = fileURLToPath(new URL('./src/', import.meta.url))
const DEFINICION = /@phosphor-icons\/react\/dist\/defs\/(\w+)\.es\.js$/
const parsear = (codigo) => parseAst(codigo, { lang: 'jsx' })

function soloVariantesUsadas() {
  let variantes = null
  return {
    name: 'safeguard:variantes-de-iconos',
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      const archivos = readdirSync(SRC, { recursive: true })
        .filter((ruta) => /\.(jsx?|json)$/.test(ruta) && !ruta.endsWith('.test.js'))
        .map((ruta) => ({ ruta: `src/${ruta.replaceAll('\\', '/')}`, codigo: readFileSync(join(SRC, ruta), 'utf8') }))
      variantes = variantesDeIconos(archivos, parsear)
    },
    transform: {
      filter: { id: DEFINICION },
      handler(codigo, id) {
        const usadas = variantes?.iconos.get(id.match(DEFINICION)[1])
        return usadas ? { code: recortarVariantes(codigo, usadas, parsear), map: { mappings: '' } } : null
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), soloVariantesUsadas()],
})
