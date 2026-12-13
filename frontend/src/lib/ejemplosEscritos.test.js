import assert from 'node:assert/strict'
import test from 'node:test'
import { duracionEjemplo, EJEMPLOS_CAJA, ejemploEnMomento, RITMO_EJEMPLOS } from './ejemplosEscritos.js'

const RITMO = { escribir: 10, mostrar: 100, borrar: 5, pausa: 50 }

test('escribe letra por letra, muestra la frase entera, la borra y hace una pausa', () => {
  assert.deepEqual(ejemploEnMomento(0, ['hola'], RITMO), { indice: 0, texto: 'h' })
  assert.deepEqual(ejemploEnMomento(25, ['hola'], RITMO), { indice: 0, texto: 'hol' })
  assert.deepEqual(ejemploEnMomento(40, ['hola'], RITMO), { indice: 0, texto: 'hola' })
  assert.deepEqual(ejemploEnMomento(139, ['hola'], RITMO), { indice: 0, texto: 'hola' })
  assert.deepEqual(ejemploEnMomento(140, ['hola'], RITMO), { indice: 0, texto: 'hol' })
  assert.deepEqual(ejemploEnMomento(159, ['hola'], RITMO), { indice: 0, texto: '' })
  assert.deepEqual(ejemploEnMomento(170, ['hola'], RITMO), { indice: 0, texto: '' })
})

test('pasa al ejemplo siguiente y vuelve a empezar al terminar la lista', () => {
  const ejemplos = ['ab', 'cd']
  const primero = duracionEjemplo('ab', RITMO)
  assert.deepEqual(ejemploEnMomento(primero, ejemplos, RITMO), { indice: 1, texto: 'c' })
  const total = primero + duracionEjemplo('cd', RITMO)
  assert.deepEqual(ejemploEnMomento(total, ejemplos, RITMO), { indice: 0, texto: 'a' })
  assert.deepEqual(ejemploEnMomento(-1, ejemplos, RITMO), { indice: 1, texto: '' })
})

test('cuenta los caracteres con tilde y los puntos suspensivos como una letra', () => {
  assert.equal(duracionEjemplo('ñá…', RITMO), 3 * 10 + 100 + 3 * 5 + 50)
  assert.deepEqual(ejemploEnMomento(20, ['ñá…'], RITMO), { indice: 0, texto: 'ñá…' })
})

test('sin ejemplos no muestra nada', () => {
  assert.deepEqual(ejemploEnMomento(1000, [], RITMO), { indice: -1, texto: '' })
})

test('los ejemplos de la caja son frases cortas que siguen a «Pegá»', () => {
  assert.ok(EJEMPLOS_CAJA.length >= 4)
  for (const ejemplo of EJEMPLOS_CAJA) {
    assert.ok(ejemplo.endsWith('…'))
    assert.ok([...ejemplo].length <= 44, ejemplo)
    assert.match(ejemplo, /^(un|una|el|la) /)
  }
  assert.ok(duracionEjemplo(EJEMPLOS_CAJA[0], RITMO_EJEMPLOS) > RITMO_EJEMPLOS.mostrar)
})
