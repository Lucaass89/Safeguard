import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { guardarBorradorCampana, leerBorradorCampana, olvidarBorradorCampana } from './borradorCampana.js'

const datos = {
  plantillas: [{ id: 'banco', canal: 'email' }, { id: 'comun', canal: 'todos' }],
  empleados: [{ id: 'ana' }, { id: 'diego' }],
}
const armado = { canal: 'email', plantillaId: 'banco', elegidos: ['ana', 'diego'], nombre: 'Prueba', paso: 3 }

describe('campaña a medio armar', () => {
  beforeEach(() => olvidarBorradorCampana())

  it('vuelve igual que como quedó', () => {
    guardarBorradorCampana('u1', armado)
    assert.deepEqual(leerBorradorCampana('u1', datos), armado)
  })

  it('no se le muestra a otra cuenta ni sin cuenta', () => {
    guardarBorradorCampana('u1', armado)
    assert.equal(leerBorradorCampana('u2', datos), null)
    guardarBorradorCampana(null, armado)
    assert.equal(leerBorradorCampana(null, datos), null)
  })

  it('saca a quien ya no está y vuelve al primer paso que falta', () => {
    guardarBorradorCampana('u1', armado)
    const sinDiego = leerBorradorCampana('u1', { ...datos, empleados: [{ id: 'ana' }] })
    assert.deepEqual(sinDiego.elegidos, ['ana'])
    assert.equal(sinDiego.paso, 3)
    assert.equal(leerBorradorCampana('u1', { ...datos, empleados: [] }).paso, 2)
    const sinPlantilla = leerBorradorCampana('u1', { ...datos, plantillas: [] })
    assert.equal(sinPlantilla.plantillaId, '')
    assert.equal(sinPlantilla.paso, 1)
  })

  it('no guarda una campaña sin empezar y se olvida al vaciarla', () => {
    const vacia = { canal: 'whatsapp', plantillaId: '', elegidos: [], nombre: ' ', paso: 0 }
    guardarBorradorCampana('u1', armado)
    guardarBorradorCampana('u1', vacia)
    assert.equal(leerBorradorCampana('u1', datos), null)
    guardarBorradorCampana('u1', armado)
    olvidarBorradorCampana()
    assert.equal(leerBorradorCampana('u1', datos), null)
  })
})
