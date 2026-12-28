import assert from 'node:assert/strict'
import { test } from 'node:test'
import { textoGuardable } from './textoGuardable.js'

test('saca los caracteres nulos, que la base rechaza', () => {
  assert.equal(textoGuardable('Factura\u0000 vencida'), 'Factura vencida')
  assert.equal(textoGuardable('\u0000\u0000'), '')
})

test('saca los emojis cortados a la mitad y deja los enteros', () => {
  assert.equal(textoGuardable('Ganaste 🎁 un premio 🎉'), 'Ganaste 🎁 un premio 🎉')
  assert.equal(textoGuardable('Ganaste 🎁'.slice(0, -1)), 'Ganaste ')
  assert.equal(textoGuardable('🎁'.slice(1) + ' un premio'), ' un premio')
  assert.ok(textoGuardable('a\ud83db\udc00c').isWellFormed())
})

test('no toca tildes, saltos de línea ni otros alfabetos', () => {
  const texto = 'Señal: «vencé» hoy\n中文 العربية'
  assert.equal(textoGuardable(texto), texto)
})

test('sin texto devuelve uno vacío', () => {
  assert.equal(textoGuardable(null), '')
  assert.equal(textoGuardable(undefined), '')
  assert.equal(textoGuardable(42), '42')
})
