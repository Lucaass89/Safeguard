import assert from 'node:assert/strict'
import { test } from 'node:test'
import { paginaPara } from './precarga.js'

const TABLA = [
  ['/', 'inicio'],
  ['/safelink', 'revisar'],
  ['/safelink/qr', 'qr'],
  ['/perfil', 'perfil'],
]

test('elige la página de la dirección exacta', () => {
  assert.equal(paginaPara('/', TABLA), 'inicio')
  assert.equal(paginaPara('/safelink', TABLA), 'revisar')
  assert.equal(paginaPara('/safelink/qr', TABLA), 'qr')
})

test('la más específica gana, sin importar el orden de la tabla', () => {
  assert.equal(paginaPara('/safelink/qr', [...TABLA].reverse()), 'qr')
})

test('una subpágina usa la de su sección', () => {
  assert.equal(paginaPara('/perfil/seguridad', TABLA), 'perfil')
  assert.equal(paginaPara('/safelink/enlaces', TABLA), 'revisar')
})

test('la barra final no cambia nada', () => {
  assert.equal(paginaPara('/perfil/', TABLA), 'perfil')
})

test('el inicio solo vale para la raíz y lo desconocido no precarga nada', () => {
  assert.equal(paginaPara('/otra-cosa', TABLA), null)
  assert.equal(paginaPara('/safelinkx', TABLA), null)
  assert.equal(paginaPara(undefined, TABLA), 'inicio')
})
