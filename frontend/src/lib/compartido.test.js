import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { textoCompartido } from './compartido.js'

describe('textoCompartido', () => {
  test('sin nada compartido no hay texto', () => {
    assert.equal(textoCompartido(), '')
    assert.equal(textoCompartido({ search: '?app=safelink', hash: '#enfoque' }), '')
    assert.equal(textoCompartido({ hash: '#compartido=%20%0A' }), '')
  })

  test('lee lo que manda la app después de #, que no llega al servidor', () => {
    const mensaje = 'Mamá, perdí el celu + la SIM: escribime a https://ejemplo.com/a?b=1&c=2#d 100%'
    assert.equal(textoCompartido({ hash: `#compartido=${encodeURIComponent(mensaje)}` }), mensaje)
  })

  test('sigue leyendo la forma de la 1.8 y las anteriores', () => {
    assert.equal(textoCompartido({ search: '?compartido=https%3A%2F%2Fejemplo.com%2Fa' }), 'https://ejemplo.com/a')
  })

  test('un texto mal codificado no rompe la pantalla', () => {
    assert.equal(textoCompartido({ hash: '#compartido=100%' }), '100%')
  })
})
