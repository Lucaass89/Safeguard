import assert from 'node:assert/strict'
import { test } from 'node:test'
import { leerEngano } from './engano.js'
import { REGLAS } from './reglasEngano.js'
import { EN_INGLES } from './reglasIngles.js'

test('cada patrón en inglés va con una regla que existe', () => {
  const conocidas = new Set(REGLAS.map((regla) => regla.id))
  for (const id of Object.keys(EN_INGLES)) assert.ok(conocidas.has(id), id)
})

test('entiende los engaños más comunes en inglés', () => {
  const pide = (texto) => leerEngano(texto).pide
  assert.ok(pide('Hi, please send me the 6-digit code you just received by SMS').includes('codigo'))
  assert.ok(pide('Reply to this email with your username and password to keep your mailbox').includes('clave'))
  assert.ok(pide('Are you available? I need you to buy some Apple gift cards for a client and send me the codes').length > 0)
})

test('un correo común en inglés no marca nada', () => {
  assert.deepEqual(leerEngano('Hi Ana, thanks for your order. Your package was delivered today. Never share your password with anyone.').senales, [])
})
