import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hueco, patron, unir } from './patrones.js'

test('patron busca palabras enteras y encuentra todas', () => {
  const pagar = patron('paga', 'deposita')
  assert.deepEqual([...'paga hoy o deposita mañana, no la pagaré ni lo depagas'.matchAll(pagar)].map(([hallado]) => hallado), ['paga', 'deposita'])
})

test('hueco no salta de una oración a otra ni pasa el largo', () => {
  const pedido = () => patron(`manda${hueco(12)}codigo`)
  assert.ok(pedido().test('manda ya el codigo'))
  assert.ok(!pedido().test('manda. el codigo'))
  assert.ok(!pedido().test('manda saludos a todos y despues el codigo'))
})

test('unir deja las opciones en un solo grupo', () => {
  const frase = patron(`${unir('tu', 'su')} clave`)
  assert.ok(frase.test('dame su clave'))
  assert.ok(!frase.test('dame la clave'))
})
