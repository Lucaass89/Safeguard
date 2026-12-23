import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { destinoRevisar, destinoSafeLink } from './redirecciones.js'

describe('destinoSafeLink', () => {
  test('sin nada va a SafeLink', () => {
    assert.equal(destinoSafeLink(''), '/safelink')
    assert.equal(destinoSafeLink('?url=%20%20'), '/safelink')
  })

  test('pasa el enlace para revisarlo', () => {
    assert.equal(
      destinoSafeLink('?url=https%3A%2F%2Fejemplo.com%2Fpromo'),
      '/safelink?compartido=https%3A%2F%2Fejemplo.com%2Fpromo',
    )
  })

  test('recorta lo muy largo', () => {
    const largo = 'https://a.com/' + 'x'.repeat(3000)
    const destino = destinoSafeLink(`?url=${encodeURIComponent(largo)}`)
    assert.equal(decodeURIComponent(destino.split('=')[1]).length, 2048)
  })
})

describe('destinoRevisar', () => {
  test('sin enlace va a la caja para revisar, que no pide cuenta', () => {
    assert.equal(destinoRevisar(''), '/revisar')
    assert.equal(destinoRevisar('?url=%20'), '/revisar')
  })

  test('conserva el enlace que manda la extensión', () => {
    assert.equal(destinoRevisar('?url=https%3A%2F%2Fejemplo.com%2Fa'), '/revisar?url=https%3A%2F%2Fejemplo.com%2Fa')
  })
})
