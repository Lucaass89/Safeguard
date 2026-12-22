import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { describe, test } from 'node:test'
import { deflateRawSync, deflateSync } from 'node:zlib'
import { inflar } from './inflar.js'

const texto = (bytes) => Buffer.from(bytes).toString('utf8')
const largo = Buffer.from(Array.from({ length: 5000 }, (_, i) => `renglón ${i} con algo distinto ${(i * 7919) % 997}`).join('\n'))

describe('inflar', () => {
  test('descomprime con y sin cabecera zlib, en todos los niveles', () => {
    for (const nivel of [0, 1, 6, 9]) {
      for (const [comprimir, nombre] of [
        [deflateSync, 'zlib'],
        [deflateRawSync, 'crudo'],
      ]) {
        const salida = inflar(comprimir(largo, { level: nivel }))
        assert.equal(salida.completo, true, `${nombre} ${nivel}`)
        assert.equal(Buffer.compare(Buffer.from(salida.datos), largo), 0, `${nombre} ${nivel}`)
      }
    }
  })

  test('usa la tabla fija en los textos cortos', () => {
    assert.equal(texto(inflar(deflateSync(Buffer.from('hola hola hola'))).datos), 'hola hola hola')
  })

  test('si viene cortado devuelve lo que se pudo leer', () => {
    const entero = deflateSync(largo)
    const salida = inflar(entero.subarray(0, Math.floor(entero.length / 2)))
    assert.equal(salida.completo, false)
    assert.ok(salida.datos.length > 1000)
    assert.ok(texto(largo).startsWith(texto(salida.datos).slice(0, 900)))
  })

  test('frena en el límite aunque el archivo sea una bomba', () => {
    const salida = inflar(deflateSync(Buffer.alloc(20_000_000)), { limite: 100_000 })
    assert.equal(salida.excedido, true)
    assert.ok(salida.datos.length <= 100_000)
  })

  test('con basura no se cuelga ni rompe', () => {
    for (let semilla = 1; semilla < 60; semilla += 1) {
      const basura = Uint8Array.from({ length: 400 }, (_, i) => (i * semilla * 31 + semilla * 7) % 256)
      assert.ok(inflar(basura, { limite: 50_000 }).datos.length <= 50_000)
    }
    assert.equal(inflar(new Uint8Array()).datos.length, 0)
  })
})
