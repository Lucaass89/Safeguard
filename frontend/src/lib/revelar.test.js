import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  clasesDeSelector,
  demoraEscalonada,
  PASO_ESCALON,
  revelarEnRuta,
  SELECTORES_REVELAR,
  TOPE_ESCALON,
} from './revelar.js'

function archivos(carpeta) {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre)
    if (statSync(ruta).isDirectory()) return archivos(ruta)
    return /\.(jsx|css)$/.test(nombre) ? [ruta] : []
  })
}

describe('aparecer al hacer scroll', () => {
  test('corre en las páginas públicas y la 404, no en el panel, la app ni lo privado', () => {
    for (const ruta of ['/', '/personas', '/empresas/', '/contacto', '/guia', '/terminos', '/privacidad', '/no-existe']) {
      assert.equal(revelarEnRuta(ruta), true, ruta)
    }
    for (const ruta of ['/panel', '/panel/historial', '/ingresar', '/adquirir', '/simulacion/abc', '/bien/abc', '/c/abc', '/safelink', '/perfil']) {
      assert.equal(revelarEnRuta(ruta), false, ruta)
    }
    assert.equal(revelarEnRuta('/', true), false)
    assert.equal(revelarEnRuta('/personas', true), false)
  })

  test('lo que entra junto aparece escalonado y con un tope', () => {
    assert.equal(demoraEscalonada(0), 0)
    assert.equal(demoraEscalonada(1), PASO_ESCALON)
    assert.equal(demoraEscalonada(3), 3 * PASO_ESCALON)
    assert.equal(demoraEscalonada(50), TOPE_ESCALON)
    assert.equal(demoraEscalonada(-2), 0)
    assert.equal(demoraEscalonada('x'), 0)
    assert.equal(demoraEscalonada(2, 100, 150), 150)
  })

  test('la lista no repite selectores', () => {
    assert.equal(new Set(SELECTORES_REVELAR).size, SELECTORES_REVELAR.length)
  })

  test('saca las clases de cada selector', () => {
    assert.deepEqual(clasesDeSelector('.lg-hero .lg-ancho > *'), ['lg-hero', 'lg-ancho'])
    assert.deepEqual(clasesDeSelector('.pe-ancho > .carrusel'), ['pe-ancho', 'carrusel'])
    assert.deepEqual(clasesDeSelector('.ne > *'), ['ne'])
  })

  test('cada clase de la lista sigue existiendo en las pantallas', () => {
    const fuente = archivos(fileURLToPath(new URL('..', import.meta.url)))
      .map((ruta) => readFileSync(ruta, 'utf8'))
      .join('\n')
    for (const selector of SELECTORES_REVELAR) {
      for (const clase of clasesDeSelector(selector)) {
        assert.ok(new RegExp(`(^|[\\s"'\`.{])${clase}(?![a-z0-9-])`).test(fuente), `falta la clase ${clase} de «${selector}»`)
      }
    }
  })
})
