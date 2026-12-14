import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  avanceDelDeslizador,
  cantidadDePersonas,
  deslizadorDePersonas,
  detalleDelPrecio,
  escalonesDePrecio,
  marcasDelDeslizador,
  MAX_DESLIZADOR,
  partesDelPrecio,
  PASOS_POR_TRAMO,
  personasDelDeslizador,
  TOPE_DESLIZADOR,
} from './deslizadorPrecio.js'
import { precioPhishguard, tramoDe, TRAMOS } from './precioPhishguard.js'

test('cada cuarto del deslizador es un tramo de precio', () => {
  assert.equal(personasDelDeslizador(1), 1)
  assert.equal(personasDelDeslizador(PASOS_POR_TRAMO), 100)
  assert.equal(personasDelDeslizador(PASOS_POR_TRAMO + 1), 102)
  assert.equal(personasDelDeslizador(2 * PASOS_POR_TRAMO), 300)
  assert.equal(personasDelDeslizador(3 * PASOS_POR_TRAMO), 600)
  assert.equal(personasDelDeslizador(MAX_DESLIZADOR), TOPE_DESLIZADOR)
  for (let pos = 1; pos <= MAX_DESLIZADOR; pos += 1) {
    const esperado = TRAMOS[Math.min(Math.floor((pos - 1) / PASOS_POR_TRAMO), TRAMOS.length - 1)]
    assert.equal(tramoDe(personasDelDeslizador(pos)), esperado, `posición ${pos}`)
  }
})

test('cada paso del deslizador cambia la cantidad y nunca vuelve atrás', () => {
  let anterior = 0
  for (let pos = 1; pos <= MAX_DESLIZADOR; pos += 1) {
    const personas = personasDelDeslizador(pos)
    assert.ok(Number.isInteger(personas))
    assert.ok(personas > anterior, `posición ${pos}`)
    anterior = personas
  }
})

test('los valores fuera de rango se llevan al borde', () => {
  assert.equal(personasDelDeslizador(-5), 1)
  assert.equal(personasDelDeslizador('abc'), 1)
  assert.equal(personasDelDeslizador(9999), TOPE_DESLIZADOR)
})

test('la cantidad escrita ubica el deslizador en su tramo', () => {
  assert.equal(deslizadorDePersonas('1'), 1)
  assert.equal(deslizadorDePersonas('25'), 25)
  assert.equal(deslizadorDePersonas('100'), 100)
  assert.equal(deslizadorDePersonas('300'), 200)
  assert.equal(deslizadorDePersonas('450'), 250)
  assert.equal(deslizadorDePersonas('600'), 300)
  assert.equal(deslizadorDePersonas('2000'), MAX_DESLIZADOR)
  assert.equal(deslizadorDePersonas('5000'), MAX_DESLIZADOR)
  assert.equal(deslizadorDePersonas(''), 1)
  for (let pos = 1; pos <= MAX_DESLIZADOR; pos += 1) {
    assert.equal(deslizadorDePersonas(personasDelDeslizador(pos)), pos)
  }
})

test('el avance va de 0 a 100 %', () => {
  assert.equal(avanceDelDeslizador(1), 0)
  assert.equal(avanceDelDeslizador(MAX_DESLIZADOR), 100)
  assert.ok(Math.abs(avanceDelDeslizador(200) - 49.9) < 0.2)
})

test('los escalones bajan con cada tramo', () => {
  const escalones = escalonesDePrecio()
  assert.deepEqual(
    escalones.map((escalon) => [escalon.rango, escalon.tarifa, escalon.alto]),
    [
      ['1 a 100', '1,18', 100],
      ['101 a 300', '1,00', 85],
      ['301 a 600', '0,83', 70],
      ['Más de 600', '0,65', 55],
    ],
  )
})

test('las marcas del deslizador son los bordes de los tramos', () => {
  assert.deepEqual(marcasDelDeslizador(), ['1', '100', '300', '600', '2.000+'])
})

test('el precio se parte para mostrarlo en grande', () => {
  assert.deepEqual(partesDelPrecio(precioPhishguard('25')), { moneda: 'USD', cifra: '29,50', pesos: '$ 44.250', porPersona: '1,18' })
  assert.deepEqual(partesDelPrecio(precioPhishguard('10')), { moneda: 'USD', cifra: '29,42', pesos: '$ 44.130', porPersona: '1,18' })
  assert.equal(partesDelPrecio(precioPhishguard('1000')).cifra, '650,00')
  assert.equal(partesDelPrecio(null), null)
})

test('cantidadDePersonas usa singular, plural y separador de miles', () => {
  assert.equal(cantidadDePersonas(1), '1 persona')
  assert.equal(cantidadDePersonas(25), '25 personas')
  assert.equal(cantidadDePersonas(2000), '2.000 personas')
})

test('detalleDelPrecio explica la cuenta o el mínimo', () => {
  assert.equal(detalleDelPrecio(precioPhishguard('25')), '25 personas × USD 1,18.')
  assert.equal(detalleDelPrecio(precioPhishguard('1200')), '1.200 personas × USD 0,65.')
  assert.equal(detalleDelPrecio(precioPhishguard('1')), 'Con 1 persona se cobra el mínimo de USD 29,42 por mes.')
  assert.equal(detalleDelPrecio(precioPhishguard('7')), 'Con 7 personas se cobra el mínimo de USD 29,42 por mes.')
  assert.equal(detalleDelPrecio(null), '')
})
