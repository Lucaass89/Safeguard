import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { suavizar, valorContado } from './contar.js'

describe('valorContado', () => {
  test('arranca en cero y termina en el valor', () => {
    assert.equal(valorContado(42, 0), 0)
    assert.equal(valorContado(42, 1), 42)
  })

  test('sube rápido al principio y frena al final', () => {
    assert.ok(suavizar(0.5) > 0.5)
    assert.equal(valorContado(100, 0.5), 88)
  })

  test('no se pasa ni baja de los extremos', () => {
    assert.equal(valorContado(13, 2), 13)
    assert.equal(valorContado(13, -1), 0)
    assert.equal(valorContado(undefined, 1), 0)
  })
})
