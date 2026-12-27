import assert from 'node:assert/strict'
import { test } from 'node:test'
import { botonDeLote, pendientesElegidas, textoSinPersonas } from './aprobarPersonas.js'

const pendiente = (id) => ({ id, estado: 'pendiente_aprobacion' })

test('aprobar o rechazar toca solo a las personas elegidas que se ven', () => {
  const elegidos = ['ana', 'juan', 'sofia', 'marta']
  assert.deepEqual(pendientesElegidas([pendiente('juan')], elegidos), ['juan'])
  assert.deepEqual(pendientesElegidas([], elegidos), [])
  assert.deepEqual(pendientesElegidas([pendiente('ana'), pendiente('juan')], ['juan']), ['juan'])
  assert.deepEqual(pendientesElegidas([pendiente('ana')], []), [])
})

test('una persona que ya no está pendiente no entra en el lote', () => {
  assert.deepEqual(pendientesElegidas([{ id: 'ana', estado: 'activo' }, pendiente('juan')], ['ana', 'juan']), ['juan'])
})

test('el botón dice a cuántas personas les toca', () => {
  assert.equal(botonDeLote('Aprobar seleccionadas', 0), 'Aprobar seleccionadas')
  assert.equal(botonDeLote('Aprobar seleccionadas', 3), 'Aprobar seleccionadas (3)')
})

test('si hay pendientes pero la búsqueda no encuentra a nadie, no dice que no hay pendientes', () => {
  assert.equal(textoSinPersonas({ pendientes: 0, vistaPendientes: true }), 'No hay personas pendientes de aprobación.')
  assert.equal(textoSinPersonas({ pendientes: 4, vistaPendientes: true }), 'Ninguna persona coincide con esos filtros.')
  assert.equal(textoSinPersonas({ pendientes: 0, vistaPendientes: false }), 'Ninguna persona coincide con esos filtros.')
})
