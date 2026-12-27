import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coincideBusqueda } from './buscarTexto.js'

const sofia = ['Sofía Muñoz', 'sofia.munoz@ejemplo.com', 'Administración']

test('encuentra con o sin tildes, con o sin mayúsculas', () => {
  for (const busqueda of ['sofia', 'Sofía', 'SOFÍA', 'muñoz', 'munoz', 'administracion', 'ADMINISTRACIÓN']) {
    assert.equal(coincideBusqueda(sofia, busqueda), true, busqueda)
  }
  assert.equal(coincideBusqueda(['Sofia'], 'sofía'), true)
})

test('busca cada palabra por separado, en cualquier orden y en cualquier dato', () => {
  assert.equal(coincideBusqueda(['Juan Carlos Pérez', 'jc@ejemplo.com'], 'juan perez'), true)
  assert.equal(coincideBusqueda(['Juan Carlos Pérez', 'jc@ejemplo.com'], 'pérez  juan'), true)
  assert.equal(coincideBusqueda(sofia, 'sofia administracion'), true)
  assert.equal(coincideBusqueda(sofia, 'sofia ventas'), false)
})

test('sin nada escrito están todas, y un dato vacío no rompe', () => {
  assert.equal(coincideBusqueda(sofia, '   '), true)
  assert.equal(coincideBusqueda([null, undefined, ''], 'ana'), false)
  assert.equal(coincideBusqueda([null, undefined], ''), true)
})
