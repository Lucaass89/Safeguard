import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { agruparActividad, detalleDe } from './agruparActividad.js'

const fila = (id, extras = {}) => ({ id, tipo: 'Enlace', texto: 'ejemplo.com.ar', nivel: 'seguro', fecha: '2026-12-22T12:00:00-03:00', ...extras })

describe('agruparActividad', () => {
  test('lo mismo revisado el mismo día queda en una sola fila', () => {
    const grupos = agruparActividad([fila('a'), fila('b'), fila('c', { texto: 'otro.com.ar' })])
    assert.deepEqual(grupos.map((grupo) => [grupo.veces, grupo.ids]), [[2, ['a', 'b']], [1, ['c']]])
  })

  test('otro día u otro resultado va aparte', () => {
    assert.equal(agruparActividad([fila('a'), fila('b', { fecha: '2026-12-20T12:00:00-03:00' }), fila('c', { nivel: 'peligroso' })]).length, 3)
  })

  test('respeta el máximo de filas y sigue contando las repetidas', () => {
    const grupos = agruparActividad([fila('a'), fila('b', { texto: 'x' }), fila('c', { texto: 'y' }), fila('d')], 2)
    assert.equal(grupos.length, 2)
    assert.equal(grupos[0].veces, 2)
  })

  test('el detalle dice cuántos y de qué', () => {
    assert.equal(detalleDe({ tipo: 'Archivo', veces: 3 }), '3 archivos')
    assert.equal(detalleDe({ tipo: 'Correo', veces: 2 }), '2 correos')
    assert.equal(detalleDe({ tipo: 'Archivo', veces: 1 }), 'Archivo')
    assert.equal(detalleDe({ tipo: 'Raro', veces: 2 }), '2 revisiones')
  })
})
