import assert from 'node:assert/strict'
import { test } from 'node:test'
import { idDelAncla } from './ancla.js'

test('saca el bloque al que lleva un enlace con #', () => {
  assert.equal(idDelAncla('#enfoque'), 'enfoque')
  assert.equal(idDelAncla('#qu%C3%A9-es'), 'qué-es')
  assert.equal(idDelAncla(''), '')
  assert.equal(idDelAncla(undefined), '')
})

test('un enlace mal cortado no tira la página', () => {
  assert.equal(idDelAncla('#%E0%A4%A'), '%E0%A4%A')
  assert.equal(idDelAncla('#100%'), '100%')
})
