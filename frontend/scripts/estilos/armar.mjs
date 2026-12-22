import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { archivoDeEstilos, estilosEnOrden } from '../../src/lib/ordenEstilos.js'

const raiz = new URL('../../', import.meta.url)
const leer = (ruta) => readFileSync(new URL(ruta, raiz), 'utf8')
const existe = (ruta) => existsSync(new URL(ruta, raiz)) && statSync(new URL(ruta, raiz)).isFile()

const estilos = estilosEnOrden('src/App.jsx', { leer, existe })
writeFileSync(new URL('src/estilos.js', raiz), archivoDeEstilos(estilos, 'src'))
console.log(`src/estilos.js: ${estilos.length} hojas de estilo en el orden de la app`)
