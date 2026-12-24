import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { diasDelPiloto, HITOS_DEL_PILOTO } from './calendarioPiloto.js'
import { DIAS_DE_PILOTO } from './pedidoPiloto.js'
import { DIAS_DEL_REFUERZO } from './planPhishguard.js'

describe('el calendario del piloto', () => {
  test('entran dos simulaciones con su refuerzo antes de que termine', () => {
    const simulaciones = HITOS_DEL_PILOTO.filter((hito) => hito.tipo === 'simulacion')
    const refuerzos = HITOS_DEL_PILOTO.filter((hito) => hito.tipo === 'refuerzo')
    assert.equal(simulaciones.length, 2)
    assert.deepEqual(
      refuerzos.map((hito) => hito.dia),
      simulaciones.map((hito) => hito.dia + DIAS_DEL_REFUERZO),
    )
    assert.ok(refuerzos.every((hito) => hito.dia < DIAS_DE_PILOTO))
    assert.equal(HITOS_DEL_PILOTO.at(-1).dia, DIAS_DE_PILOTO)
  })

  test('los hitos van en orden y ninguno cae el mismo día', () => {
    const dias = HITOS_DEL_PILOTO.map((hito) => hito.dia)
    assert.deepEqual(dias, [...new Set(dias)].sort((a, b) => a - b))
  })

  test('hay un punto por día y se marcan las tres semanas de espera', () => {
    const dias = diasDelPiloto()
    assert.equal(dias.length, DIAS_DE_PILOTO)
    assert.equal(dias.filter((dia) => dia.tipo).length, HITOS_DEL_PILOTO.length)
    assert.equal(dias.filter((dia) => dia.espera).length, 2 * (DIAS_DEL_REFUERZO - 1))
    assert.deepEqual(dias[1], { dia: 2, tipo: null, espera: true })
    assert.deepEqual(dias[DIAS_DEL_REFUERZO + 1], { dia: DIAS_DEL_REFUERZO + 2, tipo: null, espera: false })
  })
})
