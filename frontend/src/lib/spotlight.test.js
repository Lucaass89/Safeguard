import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { CON_MOUSE, clasesDelFoco, posicionDelFoco, VARIANTES_FOCO } from './spotlight.js'

const CSS = readFileSync(new URL('../components/SpotlightCard.css', import.meta.url), 'utf8')

function reglas(css) {
  const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const salida = []
  const pila = []
  let inicio = 0
  for (let i = 0; i < limpio.length; i++) {
    if (limpio[i] === '{') {
      pila.push(limpio.slice(inicio, i).trim())
      inicio = i + 1
    } else if (limpio[i] === '}') {
      const cabeza = pila.pop()
      if (!cabeza.startsWith('@')) {
        salida.push({
          selectores: cabeza.split(',').map((parte) => parte.trim()),
          cuerpo: limpio.slice(inicio, i),
          medios: pila.filter((externa) => externa.startsWith('@media')),
        })
      }
      inicio = i + 1
    }
  }
  return salida
}

function valor(regla, propiedad) {
  return regla.cuerpo.match(new RegExp(`(?:^|;)\\s*${propiedad}\\s*:\\s*([^;]+)`))?.[1].trim()
}

describe('foco que sigue al cursor', () => {
  test('el foco se ubica donde está el puntero, medido desde la esquina de la tarjeta', () => {
    assert.deepEqual(posicionDelFoco({ clientX: 340, clientY: 512 }, { left: 300, top: 400 }), { x: '40px', y: '112px' })
    assert.deepEqual(posicionDelFoco({ clientX: 120.6, clientY: 80.4 }, { left: 20.2, top: 30.1 }), { x: '100px', y: '50px' })
    assert.deepEqual(posicionDelFoco({ clientX: 10, clientY: 10 }, { left: 10, top: 10 }), { x: '0px', y: '0px' })
  })

  test('cada tarjeta lleva su variante y conserva sus propias clases', () => {
    assert.deepEqual(VARIANTES_FOCO, ['dark', 'light'])
    assert.equal(clasesDelFoco('dark', 'em-paso-pantalla'), 'spot spot-dark em-paso-pantalla')
    assert.equal(clasesDelFoco('light', 'em-celda em-celda-tablero'), 'spot spot-light em-celda em-celda-tablero')
    assert.equal(clasesDelFoco('light'), 'spot spot-light')
    assert.equal(clasesDelFoco('otra', ''), 'spot spot-dark')
    assert.equal(clasesDelFoco(undefined), 'spot spot-dark')
  })

  test('el halo, el borde y el levante existen solo con un mouse de verdad', () => {
    const efectos = reglas(CSS).filter((regla) =>
      regla.selectores.some((selector) => /::(before|after)|\[data-foco\]|:hover/.test(selector)),
    )
    assert.ok(efectos.length >= 4)
    for (const regla of efectos) {
      if (regla.medios.some((medio) => medio.includes('print'))) continue
      assert.ok(
        regla.medios.some((medio) => medio.includes(CON_MOUSE)),
        `${regla.selectores.join(', ')} tiene que estar dentro de @media ${CON_MOUSE}`,
      )
    }
    for (const regla of reglas(CSS).filter((r) => /\btransform\b|translate/.test(r.cuerpo))) {
      assert.ok(
        regla.medios.some((medio) => medio.includes('prefers-reduced-motion: no-preference')),
        `${regla.selectores.join(', ')} se mueve: va solo sin movimiento reducido`,
      )
    }
  })

  test('el halo pasa por encima del contenido sin tapar clics ni lavar el texto, y el borde queda arriba de todo', () => {
    const capas = reglas(CSS).filter((regla) => valor(regla, 'content') === "''")
    assert.ok(capas.length > 0)
    for (const regla of capas) assert.equal(valor(regla, 'pointer-events'), 'none', regla.selectores.join(', '))

    const borde = reglas(CSS).find((regla) => regla.selectores.includes('.spot::before') && valor(regla, 'mask-composite'))
    assert.equal(valor(borde, 'mask-composite'), 'exclude')
    assert.equal(valor(borde, 'padding'), '1px')

    const halo = reglas(CSS).find((regla) => regla.selectores.includes('.spot::after') && valor(regla, 'z-index'))
    const contenido = reglas(CSS).find((regla) => regla.selectores.includes('.spot > *'))
    assert.equal(valor(contenido, 'z-index'), '2')
    assert.equal(valor(halo, 'z-index'), '3')
    assert.equal(valor(borde, 'z-index'), '4')
    assert.equal(valor(halo, 'mix-blend-mode'), 'var(--spot-mezcla, normal)')
  })

  test('los colores y la mezcla son los pedidos y en el tema claro se invierten con la sección', () => {
    const tonos = (selector) =>
      reglas(CSS).find((regla) => regla.selectores.includes(selector) && valor(regla, '--spot-borde'))
    const oscura = tonos('.spot-dark')
    const clara = tonos('.spot-light')
    assert.equal(valor(oscura, '--spot-borde'), 'rgb(34 211 238 / 75%)')
    assert.equal(valor(oscura, '--spot-halo'), 'rgb(34 211 238 / 20%)')
    assert.equal(valor(oscura, '--spot-mezcla'), 'screen')
    assert.equal(valor(oscura, '--spot-alcance-halo'), '420px')
    assert.equal(valor(clara, '--spot-borde'), 'rgb(56 189 248 / 75%)')
    assert.equal(valor(clara, '--spot-halo'), 'rgb(56 189 248 / 16%)')
    assert.equal(valor(clara, '--spot-mezcla'), 'multiply')
    assert.equal(valor(clara, '--spot-alcance-halo'), '400px')
    assert.equal(valor(clara, '--spot-alza'), '-2px')
    assert.equal(valor(clara, '--spot-sombra'), '0 10px 28px -10px rgb(14 165 233 / 16%)')
    assert.ok(oscura.selectores.includes("html[data-tema='claro'] .spot-light"))
    assert.ok(clara.selectores.includes("html[data-tema='claro'] .spot-dark"))
  })
})
