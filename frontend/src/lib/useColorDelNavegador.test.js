import assert from 'node:assert/strict'
import test from 'node:test'
import { COLOR_NAVEGADOR, colorDelNavegador } from './useColorDelNavegador.js'

test('el tema oscuro pinta la barra del navegador de azul noche', () => {
  assert.equal(colorDelNavegador('oscuro'), COLOR_NAVEGADOR.oscuro)
})

test('el tema claro y uno desconocido usan el beige del fondo', () => {
  assert.equal(colorDelNavegador('claro'), COLOR_NAVEGADOR.claro)
  assert.equal(colorDelNavegador(undefined), '#f0dfcc')
})
