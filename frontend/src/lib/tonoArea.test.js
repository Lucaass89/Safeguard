import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { areasOrdenadas, CANTIDAD_TONOS_AREA, tonoDeArea } from './tonoArea.js'

describe('tonoDeArea', () => {
  const areas = areasOrdenadas([
    { departamento: 'Ventas' },
    { departamento: ' Depósito ' },
    { departamento: '' },
    { departamento: 'Administración' },
    { departamento: 'Ventas' },
  ])

  test('ordena las áreas sin repetir y llama General a las vacías', () => {
    assert.deepEqual(areas, ['Administración', 'Depósito', 'General', 'Ventas'])
  })

  test('cada área tiene su tono según su lugar en la lista', () => {
    assert.equal(tonoDeArea('Administración', areas), 0)
    assert.equal(tonoDeArea('Depósito ', areas), 1)
    assert.equal(tonoDeArea('', areas), 2)
    assert.equal(tonoDeArea('Ventas', areas), 3)
  })

  test('con más áreas que tonos vuelve a empezar, y un área desconocida usa el primero', () => {
    const muchas = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
    assert.equal(tonoDeArea('F', muchas), 5 % CANTIDAD_TONOS_AREA)
    assert.equal(tonoDeArea('Otra', muchas), 0)
  })
})
