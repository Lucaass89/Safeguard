import assert from 'node:assert/strict'
import test from 'node:test'
import { EQUIPO, hayEquipo, iniciales, nombresEnFrase, personasDelEquipo } from './equipo.js'

test('saca las iniciales del primer nombre y el último apellido', () => {
  assert.equal(iniciales('Lucas Acosta'), 'LA')
  assert.equal(iniciales('fermín lavin'), 'FL')
  assert.equal(iniciales('  Ana María  López '), 'AL')
  assert.equal(iniciales('Mauricio'), 'M')
  assert.equal(iniciales(''), '')
  assert.equal(iniciales(undefined), '')
})

test('nombra a las personas del equipo como en una frase', () => {
  assert.equal(nombresEnFrase(EQUIPO), 'Lucas, Fermín y Mauricio')
  assert.equal(nombresEnFrase([{ nombre: 'Ana Prueba' }, { nombre: 'Luis Gómez' }]), 'Ana y Luis')
  assert.equal(nombresEnFrase([{ nombre: 'Ana Prueba' }]), 'Ana')
  assert.equal(nombresEnFrase([]), '')
})

test('deja afuera a quien no tiene nombre y avisa si no hay nadie para mostrar', () => {
  assert.deepEqual(personasDelEquipo([{ nombre: ' Ana ' }, { nombre: '' }, null]), [{ nombre: 'Ana' }])
  assert.equal(hayEquipo([]), false)
  assert.equal(hayEquipo('nadie'), false)
  assert.equal(hayEquipo(EQUIPO), true)
})
