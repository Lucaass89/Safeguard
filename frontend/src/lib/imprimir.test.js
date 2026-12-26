import assert from 'node:assert/strict'
import { test } from 'node:test'
import { imprimir, puedeImprimir } from './imprimir.js'

function ventanaDePrueba() {
  const hecho = []
  return { hecho, print: () => hecho.push('print'), location: { assign: (url) => hecho.push(url) } }
}

test('en la web abre la impresión del navegador', () => {
  const ventana = ventanaDePrueba()
  assert.equal(imprimir({ version: 0, ventana }), true)
  assert.deepEqual(ventana.hecho, ['print'])
})

test('la app que ya está instalada no sabe imprimir y hay que decirlo', () => {
  const ventana = ventanaDePrueba()
  assert.equal(puedeImprimir(8), false)
  assert.equal(imprimir({ version: 8, ventana }), false)
  assert.deepEqual(ventana.hecho, [])
})

test('la app nueva le pide a Android que imprima', () => {
  const ventana = ventanaDePrueba()
  assert.equal(imprimir({ version: 9, ventana }), true)
  assert.deepEqual(ventana.hecho, ['safeguard://imprimir'])
})
