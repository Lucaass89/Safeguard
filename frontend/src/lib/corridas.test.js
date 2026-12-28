import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { finDeCorrida, sinCorridas, tablaDe } from './corridas.js'

const HEXA = tablaDe(/[0-9a-f\r\n]/i)

describe('tiras larguísimas de las mismas letras', () => {
  test('dice dónde termina la tira', () => {
    assert.equal(finDeCorrida('hola a1b2\r\nff!', 5, HEXA), 13)
    assert.equal(finDeCorrida('hola', 0, HEXA), 0)
    assert.equal(finDeCorrida('abc', 0, HEXA), 3)
    assert.equal(finDeCorrida('ñandú', 0, HEXA), 0)
    assert.equal(finDeCorrida('', 0, HEXA), 0)
  })

  test('saca solo las que pasan del mínimo y deja lo demás igual', () => {
    const larga = 'a1'.repeat(10)
    assert.equal(sinCorridas(`uno ${larga} dos ff tres`, HEXA, 20), 'uno  dos ff tres')
    assert.equal(sinCorridas(`${larga}x${larga}`, HEXA, 20), 'x')
    assert.equal(sinCorridas(larga, HEXA, 20), '')
    assert.equal(sinCorridas(larga, HEXA, 21), larga)
    assert.equal(sinCorridas('', HEXA, 1), '')
  })

  test('una de veinte millones de letras no la traba', () => {
    const tira = 'a1b2'.repeat(5_000_000)
    assert.equal(sinCorridas(`antes ${tira} después`, HEXA, 300), 'antes  después')
  })

  test('la tabla puede leer los bytes con otras letras', () => {
    const deWindows = tablaDe(/€/, (byte) => new TextDecoder('windows-1252').decode(Uint8Array.of(byte)))
    assert.equal(deWindows[0x80], 1)
    assert.equal(deWindows.reduce((total, uno) => total + uno, 0), 1)
  })
})
