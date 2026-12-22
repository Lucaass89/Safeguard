import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ANIMOS, BRAZOS, animoDeNivel, animoDeRespuesta, animoValido, brazosValidos, faseDe } from './animoFaro.js'

test('cada color del semáforo tiene un gesto de Faro', () => {
  assert.equal(animoDeNivel('rojo'), 'alerta')
  assert.equal(animoDeNivel('amarillo'), 'dudando')
  assert.equal(animoDeNivel('gris'), 'dudando')
  assert.equal(animoDeNivel('verde'), 'contento')
  for (const nivel of ['verde', 'amarillo', 'rojo', 'gris']) assert.ok(ANIMOS.includes(animoDeNivel(nivel)))
})

test('el verde no festeja: no ver señales no es lo mismo que seguro', () => {
  assert.notEqual(animoDeNivel('verde'), 'feliz')
})

test('sin color conocido, Faro queda contento', () => {
  assert.equal(animoDeNivel(undefined), 'contento')
  assert.equal(animoDeNivel('azul'), 'contento')
})

test('en el juego, Faro duda hasta que respondés y después reacciona', () => {
  assert.equal(animoDeRespuesta(false, false), 'dudando')
  assert.equal(animoDeRespuesta(true, true), 'feliz')
  assert.equal(animoDeRespuesta(true, false), 'alerta')
})

test('los gestos y los brazos desconocidos vuelven a lo de siempre', () => {
  assert.equal(animoValido('feliz'), 'feliz')
  assert.equal(animoValido('enojado'), 'contento')
  assert.equal(brazosValidos('saluda'), 'saluda')
  assert.equal(brazosValidos('baila'), null)
  assert.equal(brazosValidos(undefined), null)
  assert.equal(new Set(ANIMOS).size, ANIMOS.length)
  assert.equal(new Set(BRAZOS).size, BRAZOS.length)
})

test('cada Faro parpadea y se mece con su propio ritmo', () => {
  const fases = ['«r0»', '«r1»', '«r2»', '«r3»', '«r4»', '«r5»'].map((id) => faseDe(id))
  for (const fase of fases) {
    assert.ok(fase >= 0 && fase < 6, String(fase))
    assert.equal(Math.round(fase * 10), fase * 10)
  }
  assert.ok(new Set(fases).size > 3)
  assert.equal(faseDe('«r1»'), faseDe('«r1»'))
  assert.ok(faseDe('abc', 2) < 2)
  assert.equal(faseDe('abc', 0), 0)
  assert.equal(faseDe(undefined), 0)
})
