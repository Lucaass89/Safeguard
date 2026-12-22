import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { describe, test } from 'node:test'
import { parseAst } from 'vite'
import { DE_FOSFORO, PESOS, recortarVariantes, variantesDeIconos } from './variantesIconos.js'

const parsear = (codigo) => parseAst(codigo, { lang: 'jsx' })
const importar = (...nombres) => nombres.map((n) => `import { ${n} } from '${DE_FOSFORO}${n}'`).join('\n')

function analizar(archivos) {
  const lista = Object.entries(archivos).map(([ruta, codigo]) => ({ ruta, codigo }))
  return variantesDeIconos(lista, parsear, lista[0].ruta)
}

function pesosDe(resultado, icono) {
  return [...resultado.iconos.get(icono)].sort()
}

function* nodos(raiz) {
  const pila = [raiz]
  while (pila.length) {
    const nodo = pila.pop()
    yield nodo
    for (const valor of Object.values(nodo)) {
      if (Array.isArray(valor)) pila.push(...valor.filter((h) => typeof h?.type === 'string'))
      else if (typeof valor?.type === 'string') pila.push(valor)
    }
  }
}

describe('variantesDeIconos', () => {
  test('toma la variante escrita en la etiqueta, regular si no tiene y las dos de un ternario', () => {
    const resultado = analizar({
      'src/main.jsx': [
        importar('Star', 'Moon', 'Sun'),
        'export default function App({ activo }) {',
        "  return <><Star weight=\"bold\" /><Moon /><Sun weight={activo ? 'fill' : 'duotone'} /></>",
        '}',
      ].join('\n'),
    })
    assert.deepEqual(pesosDe(resultado, 'Star'), ['bold'])
    assert.deepEqual(pesosDe(resultado, 'Moon'), ['regular'])
    assert.deepEqual(pesosDe(resultado, 'Sun'), ['duotone', 'fill'])
  })

  test('sigue el ícono hasta el componente que lo dibuja, aunque esté en otro archivo', () => {
    const resultado = analizar({
      'src/main.jsx': `import IconoDuo from './IconoDuo.jsx'\n${importar('Star')}\nexport default function App() { return <IconoDuo icono={Star} /> }`,
      'src/IconoDuo.jsx': 'export default function IconoDuo({ icono: Icono }) { return <span><Icono weight="duotone" /></span> }',
    })
    assert.deepEqual(pesosDe(resultado, 'Star'), ['duotone'])
  })

  test('sigue listas, objetos, tablas y funciones que lo devuelven', () => {
    const resultado = analizar({
      'src/main.jsx': [
        importar('Star', 'Moon', 'Sun', 'Bell', 'Flag'),
        "const PUNTOS = [{ icono: Star, texto: 'uno' }, { icono: Moon, texto: 'dos' }]",
        'const BANDERAS = [{ icono: Flag }].map((b) => b.icono)',
        'const TABLA = { a: Sun, b: Moon }',
        'function iconoDe(subio) { return subio ? Bell : Star }',
        'export default function App({ clave, subio }) {',
        '  const Elegido = TABLA[clave] ?? Sun',
        '  const Flecha = iconoDe(subio)',
        '  const [Bandera] = BANDERAS',
        '  return (',
        '    <>',
        '      {PUNTOS.map(({ icono: Icono, texto }) => <p key={texto}><Icono weight="duotone" />{texto}</p>)}',
        '      <Elegido weight="fill" />',
        '      <Flecha weight="bold" />',
        '      <Bandera weight="fill" />',
        '    </>',
        '  )',
        '}',
      ].join('\n'),
    })
    assert.deepEqual(pesosDe(resultado, 'Star'), ['bold', 'duotone'])
    assert.deepEqual(pesosDe(resultado, 'Moon'), ['duotone', 'fill'])
    assert.deepEqual(pesosDe(resultado, 'Sun'), ['fill'])
    assert.deepEqual(pesosDe(resultado, 'Bell'), ['bold'])
    assert.deepEqual(pesosDe(resultado, 'Flag'), ['fill'])
  })

  test('sigue lo que se exporta hasta quien lo importa', () => {
    const resultado = analizar({
      'src/main.jsx': "import { CANALES } from './datos.js'\nexport default function App() { return CANALES.map(({ id, icono: Icono }) => <Icono key={id} weight=\"bold\" />) }",
      'src/datos.js': `${importar('Star')}\nexport const CANALES = [{ id: 'a', icono: Star }]`,
    })
    assert.deepEqual(pesosDe(resultado, 'Star'), ['bold'])
  })

  test('sigue lo que se exporta desestructurado', () => {
    const resultado = analizar({
      'src/main.jsx': "import { Estrella, Luna } from './datos.js'\nexport default function App() { return <><Estrella weight=\"fill\" /><Luna weight=\"thin\" /></> }",
      'src/datos.js': `${importar('Star', 'Moon')}\nexport const { icono: Estrella } = { icono: Star }\nexport const [Luna = Moon] = []`,
    })
    assert.deepEqual(pesosDe(resultado, 'Star'), ['fill'])
    assert.deepEqual(pesosDe(resultado, 'Moon'), ['thin'])
  })

  test('si la app rearma elementos con React, a todos les deja las variantes escritas', () => {
    for (const rearmar of ["import { cloneElement } from 'react'\nexport const otro = (e) => cloneElement(e, { weight: 'fill' })", "import * as React from 'react'\nexport const contar = (h) => React.Children.count(h)"]) {
      const resultado = analizar({
        'src/main.jsx': `import './rearmar.js'\n${importar('Star')}\nexport default function App() { return <Star weight="bold" /> }`,
        'src/rearmar.js': rearmar,
      })
      assert.deepEqual(pesosDe(resultado, 'Star'), [...resultado.comunes].sort())
    }
    const comun = analizar({
      'src/main.jsx': `${importar('Star')}\nexport default function App() { const a = document.createElement('a'); return <Star weight="bold" title={a.href} /> }`,
    })
    assert.deepEqual(pesosDe(comun, 'Star'), ['bold'])
  })

  test('un nombre local igual al del ícono no se confunde con él', () => {
    const resultado = analizar({
      'src/main.jsx': [
        importar('Star'),
        'function Fila({ Star }) { return <Star weight="fill" /> }',
        'export default function App() { return <><Star weight="bold" /><Fila Star={() => null} /></> }',
      ].join('\n'),
    })
    assert.deepEqual(pesosDe(resultado, 'Star'), ['bold'])
  })

  test('si no puede seguir el ícono, deja las variantes que aparecen escritas en el código', () => {
    const resultado = analizar({
      'src/main.jsx': [
        importar('Star', 'Moon', 'Sun'),
        "import { useState } from 'react'",
        "const ESTILO = { weight: 'light' }",
        'export default function App(props) {',
        '  const [Icono] = useState(Star)',
        '  return <><Icono weight="bold" /><Moon {...props} /><Sun weight={props.peso} /><i style={ESTILO} /></>',
        '}',
      ].join('\n'),
    })
    assert.deepEqual([...resultado.comunes].sort(), ['bold', 'light', 'regular'])
    for (const icono of ['Star', 'Moon', 'Sun']) assert.deepEqual(pesosDe(resultado, icono), ['bold', 'light', 'regular'])
  })

  test('cuenta los textos de los JSON que usa la app y no los de archivos que no usa', () => {
    const resultado = analizar({
      'src/main.jsx': `import datos from './datos.json'\n${importar('Star')}\nexport default function App() { return <Star weight={datos.peso} /> }`,
      'src/datos.json': '{ "peso": "thin" }',
      'src/suelto.js': "export const PESO = 'light'",
    })
    assert.deepEqual(pesosDe(resultado, 'Star'), ['regular', 'thin'])
  })

  test('un archivo que se importa al abrir no deja seguir lo que exporta', () => {
    const resultado = analizar({
      'src/main.jsx': "const datos = import('./datos.js')\nexport default function App() { return null }",
      'src/datos.js': `${importar('Star')}\nexport const ICONO = Star\nexport function Ver() { return <Star weight="fill" /> }`,
    })
    assert.deepEqual(pesosDe(resultado, 'Star'), ['fill', 'regular'])
  })

  test('no recorta nada si un ícono se importa de otra forma o falta la entrada', () => {
    assert.equal(analizar({ 'src/main.jsx': "import { Star } from '@phosphor-icons/react'\nexport default () => <Star />" }), null)
    assert.equal(analizar({ 'src/main.jsx': `export { Star } from '${DE_FOSFORO}Star'` }), null)
    assert.equal(variantesDeIconos([{ ruta: 'src/otro.jsx', codigo: '' }], parsear), null)
  })
})

describe('recortarVariantes', () => {
  const icono = [
    'import * as e from "react";',
    'const a = /* @__PURE__ */ new Map([',
    '  ["bold", e.createElement("path", { d: "M1" })],',
    '  ["duotone", e.createElement(e.Fragment, null, e.createElement("path", { d: "M2", opacity: "0.2" }))],',
    '  ["regular", e.createElement("path", { d: "M3" })]',
    ']);',
    'export { a as default };',
  ].join('\n')

  test('deja solo las variantes pedidas, sin tocar el resto del archivo', () => {
    assert.equal(
      recortarVariantes(icono, new Set(['duotone', 'regular']), parsear),
      [
        'import * as e from "react";',
        'const a = /* @__PURE__ */ new Map([["duotone", e.createElement(e.Fragment, null, e.createElement("path", { d: "M2", opacity: "0.2" }))], ["regular", e.createElement("path", { d: "M3" })]]);',
        'export { a as default };',
      ].join('\n'),
    )
  })

  test('nunca deja un ícono vacío', () => {
    assert.equal(recortarVariantes(icono, new Set(['thin']), parsear), icono)
  })

  test('avisa si el archivo no tiene la forma que espera', () => {
    assert.throws(() => recortarVariantes('export default 1', new Set(['bold']), parsear), /variantes/)
    assert.throws(() => recortarVariantes('const a = new Map([["negrita", 1]])', new Set(['bold']), parsear), /otra forma/)
  })
})

describe('con el código de la app', () => {
  const src = new URL('../', import.meta.url)
  const archivos = readdirSync(src, { recursive: true })
    .map((ruta) => ruta.replaceAll('\\', '/'))
    .filter((ruta) => /\.(jsx?|json)$/.test(ruta) && !ruta.endsWith('.test.js'))
    .map((ruta) => ({ ruta: `src/${ruta}`, codigo: readFileSync(new URL(ruta, src), 'utf8') }))
  const resultado = variantesDeIconos(archivos, parsear)
  const fosforo = archivos
    .filter(({ ruta }) => /\.jsx?$/.test(ruta))
    .map(({ codigo }) => {
      const programa = parsear(codigo)
      const locales = new Map()
      for (const s of programa.body) {
        if (s.type === 'ImportDeclaration' && s.source.value.startsWith(DE_FOSFORO)) for (const e of s.specifiers) locales.set(e.local.name, s.source.value.slice(DE_FOSFORO.length))
      }
      return { programa, locales }
    })
    .filter(({ locales }) => locales.size)

  test('sigue todos los íconos de la app', () => {
    assert.ok(resultado, 'El análisis dejó de recortar: los íconos se importan de a uno desde @phosphor-icons/react/dist/csr/')
    const importados = new Set(fosforo.flatMap(({ locales }) => [...locales.values()]))
    assert.deepEqual([...resultado.iconos.keys()].sort(), [...importados].sort())
    for (const [icono, pesos] of resultado.iconos) {
      assert.ok(pesos.size > 0, icono)
      for (const peso of pesos) assert.ok(PESOS.includes(peso), `${icono}: ${peso}`)
    }
  })

  test('cada ícono conserva las variantes con que se lo dibuja directo o dentro de IconoDuo', () => {
    for (const { programa, locales } of fosforo) {
      for (const nodo of nodos(programa)) {
        if (nodo.type !== 'JSXOpeningElement' || nodo.name.type !== 'JSXIdentifier') continue
        if (locales.has(nodo.name.name)) {
          const atributo = nodo.attributes.find((a) => a.name?.name === 'weight')
          const valor = atributo?.value?.type === 'JSXExpressionContainer' ? atributo.value.expression : atributo?.value
          const peso = !atributo ? 'regular' : valor?.type === 'Literal' ? valor.value : null
          if (peso) assert.ok(resultado.iconos.get(locales.get(nodo.name.name)).has(peso), `${locales.get(nodo.name.name)}: ${peso}`)
        }
        if (nodo.name.name === 'IconoDuo') {
          const icono = nodo.attributes.find((a) => a.name?.name === 'icono')?.value?.expression
          if (icono?.type === 'Identifier' && locales.has(icono.name)) assert.ok(resultado.iconos.get(locales.get(icono.name)).has('duotone'), locales.get(icono.name))
        }
      }
    }
  })

  test('el recorte deja intactas las variantes que quedan en cada ícono', async () => {
    const definiciones = new URL('../../node_modules/@phosphor-icons/react/dist/defs/', import.meta.url)
    const cargar = async (codigo) => {
      const sinReact = codigo.replace(/import \* as (\w+) from "react";/, 'const $1 = { createElement: (...partes) => partes, Fragment: "Fragment" };')
      return (await import(`data:text/javascript,${encodeURIComponent(sinReact)}`)).default
    }
    for (const [icono, pesos] of resultado.iconos) {
      const original = readFileSync(new URL(`${icono}.es.js`, definiciones), 'utf8')
      const antes = await cargar(original)
      const despues = await cargar(recortarVariantes(original, pesos, parsear))
      assert.deepEqual([...despues.keys()], [...antes.keys()].filter((peso) => pesos.has(peso)), icono)
      for (const [peso, dibujo] of despues) assert.deepEqual(dibujo, antes.get(peso), `${icono}: ${peso}`)
    }
  })
})
