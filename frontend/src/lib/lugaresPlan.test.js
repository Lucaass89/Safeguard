import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { lugaresDelPlan, personasPorPunto, titularDelPlan } from './lugaresPlan.js'
import { estadoPlan } from './precioPhishguard.js'

const equipo = (activos, otros = 0) => [
  ...Array.from({ length: activos }, (_, i) => ({ id: `a${i}`, estado: 'activo' })),
  ...Array.from({ length: otros }, (_, i) => ({ id: `p${i}`, estado: 'pendiente_aprobacion' })),
]

describe('lugaresDelPlan', () => {
  test('un círculo por lugar: los ocupados, los libres y el margen del 10 %', () => {
    const lugares = lugaresDelPlan(estadoPlan(25, equipo(24, 2)))
    assert.equal(lugares.porPunto, 1)
    assert.equal(lugares.puntos.length, 28)
    assert.equal(lugares.puntos.filter((punto) => punto.ocupado).length, 24)
    assert.equal(lugares.puntos.filter((punto) => punto.margen).length, 3)
    assert.deepEqual([lugares.ocupados, lugares.libres, lugares.margen, lugares.margenUsado], [24, 1, 3, 0])
  })

  test('quien está en el margen ocupa los círculos del margen', () => {
    const lugares = lugaresDelPlan(estadoPlan(25, equipo(27)))
    assert.deepEqual(lugares.puntos.slice(24).map((punto) => [punto.ocupado, punto.margen]), [
      [true, false],
      [true, true],
      [true, true],
      [false, true],
    ])
    assert.equal(lugares.margenUsado, 2)
    assert.equal(lugares.libres, 0)
  })

  test('en un plan grande cada círculo junta varias personas', () => {
    assert.equal(personasPorPunto(28), 1)
    assert.equal(personasPorPunto(330), 5)
    assert.equal(personasPorPunto(660), 10)
    const lugares = lugaresDelPlan(estadoPlan(600, equipo(1)))
    assert.equal(lugares.porPunto, 10)
    assert.equal(lugares.puntos.length, 66)
    assert.equal(lugares.puntos.filter((punto) => punto.ocupado).length, 1)
    assert.equal(lugares.puntos.filter((punto) => punto.margen).length, 6)
  })

  test('sin plan no hay lugares', () => {
    assert.equal(lugaresDelPlan(null), null)
  })
})

describe('titularDelPlan', () => {
  test('cuenta contra lo contratado y avisa si se usa el margen', () => {
    assert.deepEqual(titularDelPlan(estadoPlan(25, equipo(24))), { numero: 24, texto: 'de 25 lugares ocupados' })
    assert.equal(titularDelPlan(estadoPlan(25, equipo(26))).texto, 'de 25 lugares: 1 persona está en el margen')
    assert.equal(titularDelPlan(estadoPlan(25, equipo(28))).texto, 'de 25 lugares: 3 personas están en el margen')
    assert.equal(titularDelPlan(null), null)
  })
})
