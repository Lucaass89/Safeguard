import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarExe, unir } from '../../eval/armarArchivos.js'
import { leerPrograma, senalesDePrograma } from './programas.js'

const ids = (bytes, tipo = 'exe') => senalesDePrograma(bytes, tipo).map((senal) => senal.id)

describe('programas de Windows', () => {
  test('dice si viene firmado', () => {
    assert.equal(leerPrograma(armarExe({ firmado: true })).firmado, true)
    assert.equal(leerPrograma(armarExe()).firmado, false)
    assert.deepEqual(ids(armarExe()), ['arc_sin_firma'])
    assert.deepEqual(ids(armarExe({ firmado: true })), [])
  })

  test('reconoce un programa empaquetado para esconderse', () => {
    const bytes = armarExe({ firmado: true })
    bytes.set(new TextEncoder().encode('UPX0\0'), 376)
    assert.deepEqual(ids(bytes), ['arc_empaquetado'])
  })

  test('encuentra adentro lo que usan los que roban datos', () => {
    const bytes = unir(armarExe({ firmado: true }), '\0\0C:\\Users\\x\\AppData\\Google\\Chrome\\User Data\\Default\\Login Data\0\0https://api.telegram.org/bot12:abc\0')
    assert.deepEqual(ids(bytes), ['arc_orden_roba', 'arc_orden_bot'])
  })

  test('lo que no es un programa de Windows no se analiza como tal', () => {
    assert.equal(leerPrograma(new Uint8Array(500)), null)
    assert.deepEqual(ids(new Uint8Array(500), 'elf'), [])
  })
})
