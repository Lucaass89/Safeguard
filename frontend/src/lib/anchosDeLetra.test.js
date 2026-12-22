import assert from 'node:assert/strict'
import { test } from 'node:test'
import { anchoDeTexto, parteDelAncho } from './anchosDeLetra.js'

const cerca = (a, b, margen = 0.005) => Math.abs(a - b) <= margen

test('cada letra ocupa lo suyo: una «i» no mide lo mismo que una «m»', () => {
  assert.ok(anchoDeTexto('iiii') < anchoDeTexto('mm'))
  assert.equal(anchoDeTexto('a'), 556)
  assert.equal(anchoDeTexto(''), 0)
  assert.equal(anchoDeTexto(null), 0)
})

test('las tildes no cambian el ancho', () => {
  assert.equal(anchoDeTexto('información'), anchoDeTexto('informacion'))
  assert.equal(anchoDeTexto('Ñandú'), anchoDeTexto('Nandu'))
})

test('dice qué parte del renglón va hasta una letra', () => {
  assert.equal(parteDelAncho('hola', 0), 0)
  assert.equal(parteDelAncho('hola', 4), 1)
  assert.equal(parteDelAncho('hola', 9), 1)
  assert.equal(parteDelAncho('', 2), 0)
  assert.ok(cerca(parteDelAncho('mmii', 2), 0.79))
  assert.equal(parteDelAncho('mmii', 2, { pareja: true }), 0.5)
  assert.equal(parteDelAncho('\u0301\u0301', 1), 0.5)
})

test('la parte crece con cada letra', () => {
  const texto = 'Detectamos un acceso inusual a su cuenta. Por su seguridad,'
  const partes = Array.from({ length: texto.length + 1 }, (_, i) => parteDelAncho(texto, i))
  assert.ok(partes.every((parte, i) => i === 0 || parte > partes[i - 1]))
})
