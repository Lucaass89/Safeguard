import assert from 'node:assert/strict'
import { test } from 'node:test'
import { armarCifra, conMiles, partirCifra } from './cifras.js'

test('separa el número de lo que lo acompaña', () => {
  assert.deepEqual(partirCifra('50.000'), { antes: '', valor: 50000, miles: true, despues: '' })
  assert.deepEqual(partirCifra('6 h'), { antes: '', valor: 6, miles: false, despues: ' h' })
  assert.deepEqual(partirCifra('62'), { antes: '', valor: 62, miles: false, despues: '' })
  assert.deepEqual(partirCifra('USD 29'), { antes: 'USD ', valor: 29, miles: false, despues: '' })
})

test('lo que no es una cifra simple se deja como está', () => {
  assert.equal(partirCifra('Sin datos'), null)
  assert.equal(partirCifra('1,5 h'), null)
  assert.equal(partirCifra(''), null)
  assert.equal(partirCifra(undefined), null)
})

test('vuelve a armar la cifra con el mismo formato mientras cuenta', () => {
  const partes = partirCifra('50.000')
  assert.equal(armarCifra(partes, 50000), '50.000')
  assert.equal(armarCifra(partes, 0), '0')
  assert.equal(armarCifra(partes, 1234.4), '1.234')
  assert.equal(armarCifra(partirCifra('6 h'), 3), '3 h')
  assert.equal(armarCifra(partirCifra('6 h'), 6), '6 h')
})

test('los miles van con punto', () => {
  assert.equal(conMiles(999), '999')
  assert.equal(conMiles(1000), '1.000')
  assert.equal(conMiles(1234567), '1.234.567')
  assert.equal(conMiles(-5), '0')
})
