import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ANIMOS, BRAZOS } from './animoFaro.js'
import { PREGUNTAS_FARO, preguntaFaro } from './conoceAFaro.js'

test('cada pregunta para Faro tiene su respuesta, su gesto y no se repite', () => {
  assert.ok(PREGUNTAS_FARO.length >= 4)
  assert.equal(new Set(PREGUNTAS_FARO.map((p) => p.id)).size, PREGUNTAS_FARO.length)
  assert.equal(new Set(PREGUNTAS_FARO.map((p) => p.pregunta)).size, PREGUNTAS_FARO.length)
  for (const p of PREGUNTAS_FARO) {
    assert.match(p.pregunta, /^¿.+\?$/)
    assert.ok(p.respuesta.length > 40 && p.respuesta.length <= 200, p.id)
    assert.ok(ANIMOS.includes(p.animo), p.id)
    assert.ok(p.brazos === null || BRAZOS.includes(p.brazos), p.id)
  }
})

test('el título toma el color del cielo de la hora y no el del tema', () => {
  const css = readFileSync(new URL('../components/ConoceAFaro.css', import.meta.url), 'utf8')
  assert.match(css, /\.caf\.bienvenida-cielo \{[^}]*--sg-titulo: var\(--cielo-tinta\);/)
})

test('la primera respuesta presenta a Faro', () => {
  assert.equal(PREGUNTAS_FARO[0].id, 'quien')
  assert.match(PREGUNTAS_FARO[0].respuesta, /Soy Faro/)
})

test('Faro no dice que el verde es seguro y no promete cosas que no hace', () => {
  const verde = preguntaFaro('verde').respuesta
  assert.match(verde, /no vimos señales/)
  assert.doesNotMatch(verde, /es seguro/i)
  for (const p of PREGUNTAS_FARO) assert.doesNotMatch(p.respuesta, /garantiz|100 ?%|siempre acierta/i)
})

test('lo que dice de las claves coincide con el aviso del pie', () => {
  assert.match(preguntaFaro('claves').respuesta, /^Nunca\..*claves ni códigos/)
})

test('lo que dice si ya tocaste el enlace coincide con lo que responde el chat', () => {
  assert.match(preguntaFaro('clic').respuesta, /No completes nada en esa página\. Si escribiste una clave, cambiala desde el sitio oficial, entrando vos\./)
})

test('una pregunta desconocida vuelve a la presentación', () => {
  assert.equal(preguntaFaro('otra').id, 'quien')
})
