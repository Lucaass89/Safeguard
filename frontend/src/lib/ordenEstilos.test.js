import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { describe, test } from 'node:test'
import { archivoDeEstilos, estilosEnOrden, importacionesDe } from './ordenEstilos.js'

function arbol(archivos) {
  return {
    leer: (ruta) => archivos[ruta],
    existe: (ruta) => ruta in archivos,
  }
}

describe('importacionesDe', () => {
  test('toma las importaciones relativas en el orden en que aparecen', () => {
    const codigo = [
      "import { useState } from 'react'",
      "import Logo from './Logo.jsx'",
      "import './Logo.css'",
      'import {',
      '  uno,',
      '  dos,',
      "} from '../lib/varios.js'",
      "export { tres } from './tres.js'",
      "export * from './todo.js'",
      "const Pagina = lazy(() => import('./pages/Pagina.jsx'))",
    ].join('\n')
    assert.deepEqual(importacionesDe(codigo), [
      './Logo.jsx',
      './Logo.css',
      '../lib/varios.js',
      './tres.js',
      './todo.js',
      './pages/Pagina.jsx',
    ])
  })

  test('deja afuera los paquetes', () => {
    assert.deepEqual(importacionesDe("import { createClient } from '@supabase/supabase-js'\nimport 'pdfjs-dist'"), [])
  })
})

describe('estilosEnOrden', () => {
  test('cada hoja va donde aparece por primera vez, recorriendo en profundidad', () => {
    const archivos = arbol({
      'src/App.jsx': "import A from './A.jsx'\nimport B from './B.jsx'\nimport './App.css'",
      'src/A.jsx': "import Comun from './Comun.jsx'\nimport './A.css'",
      'src/B.jsx': "import './B.css'\nimport Comun from './Comun.jsx'",
      'src/Comun.jsx': "import './Comun.css'",
      'src/A.css': '',
      'src/B.css': '',
      'src/App.css': '',
      'src/Comun.css': '',
    })
    assert.deepEqual(estilosEnOrden('src/App.jsx', archivos), ['src/Comun.css', 'src/A.css', 'src/B.css', 'src/App.css'])
  })

  test('cuenta las páginas que se cargan al abrirlas en su lugar', () => {
    const archivos = arbol({
      'src/App.jsx': "import Marco from './Marco.jsx'\nconst P = lazy(() => import('./pages/P.jsx'))\nconst Q = lazy(() => import('./pages/Q.jsx'))",
      'src/Marco.jsx': "import './Marco.css'",
      'src/pages/P.jsx': "import Marco from '../Marco.jsx'\nimport './P.css'",
      'src/pages/Q.jsx': "import './Q.css'",
      'src/Marco.css': '',
      'src/pages/P.css': '',
      'src/pages/Q.css': '',
    })
    assert.deepEqual(estilosEnOrden('src/App.jsx', archivos), ['src/Marco.css', 'src/pages/P.css', 'src/pages/Q.css'])
  })

  test('completa la extensión, aguanta ciclos y saltea lo que no existe', () => {
    const archivos = arbol({
      'src/App.jsx': "import a from './lib/a'\nimport Falta from './Falta.jsx'\nimport './App.css'",
      'src/lib/a.js': "import b from './b.js'\nimport '../a.css'",
      'src/lib/b.js': "import a from './a.js'",
      'src/a.css': '',
      'src/App.css': '',
    })
    assert.deepEqual(estilosEnOrden('src/App.jsx', archivos), ['src/a.css', 'src/App.css'])
  })
})

test('archivoDeEstilos escribe una importación por hoja, relativa a la carpeta', () => {
  assert.equal(archivoDeEstilos(['src/index.css', 'src/pages/Personas.css'], 'src'), "import './index.css'\nimport './pages/Personas.css'\n")
})

describe('las hojas de la app', () => {
  const raiz = new URL('../../', import.meta.url)
  const leer = (ruta) => readFileSync(new URL(ruta, raiz), 'utf8')
  const existe = (ruta) => existsSync(new URL(ruta, raiz)) && statSync(new URL(ruta, raiz)).isFile()

  test('src/estilos.js está al día (si falla, corré npm run estilos)', () => {
    const estilos = estilosEnOrden('src/App.jsx', { leer, existe })
    assert.equal(leer('src/estilos.js'), archivoDeEstilos(estilos, 'src'))
  })

  test('main.jsx carga la lista antes de la app y las hojas que pisan al final', () => {
    const main = leer('src/main.jsx')
    const lugar = (texto) => {
      const indice = main.indexOf(texto)
      assert.notEqual(indice, -1, `falta ${texto} en main.jsx`)
      return indice
    }
    const orden = [
      "import './index.css'",
      "import './estilos.js'",
      "import App from './App.jsx'",
      "import './TemaOscuro.css'",
      "import './pages/Noche.css'",
      "import './Diseno.css'",
      "import './Marca.css'",
      "import './Movimiento.css'",
    ].map(lugar)
    assert.deepEqual(orden, [...orden].sort((a, b) => a - b))
  })
})
