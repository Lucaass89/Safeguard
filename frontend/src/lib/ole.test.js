import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarMacros, armarOle, comprimirVba } from '../../eval/armarArchivos.js'
import { codigoDeMacros, descomprimirVba, esOle, leerOle, tieneMacros } from './ole.js'

const comoTexto = (bytes) => new TextDecoder().decode(bytes)

describe('leerOle', () => {
  test('recorre las carpetas y lee cada parte', () => {
    const ole = leerOle(armarOle([
      { ruta: 'WordDocument', datos: 'x'.repeat(1300) },
      { ruta: 'Macros/VBA/dir', datos: 'corto' },
    ]))
    assert.deepEqual(ole.entradas.map((entrada) => entrada.ruta).sort(), ['Macros/VBA/dir', 'WordDocument'])
    assert.equal(comoTexto(ole.entradas.find((entrada) => entrada.nombre === 'WordDocument').leer()), 'x'.repeat(1300))
  })

  test('lo que no es de Office viejo devuelve null', () => {
    assert.equal(leerOle(new Uint8Array(2000)), null)
    assert.equal(esOle(null), false)
  })

  test('un tamaño falso no hace fallar la lectura ni la deja dando vueltas', () => {
    const con = (cambios) => {
      const bytes = Uint8Array.from(armarOle([{ ruta: 'WordDocument', datos: 'x'.repeat(5000) }, { ruta: 'Macros/VBA/dir', datos: 'corto' }]))
      const vista = new DataView(bytes.buffer)
      for (const [lugar, largo, valor] of cambios) vista[`setUint${largo}`](lugar, valor, true)
      return bytes
    }
    assert.equal(leerOle(con([[32, 16, 31]])), null)
    const inicio = performance.now()
    for (const cambios of [[[68, 32, 0]], [[30, 16, 16], [68, 32, 0]], [[48, 32, 0xfffffff0]], [[60, 32, 1], [64, 32, 9000]]]) {
      assert.doesNotThrow(() => leerOle(con(cambios))?.entradas.forEach((entrada) => entrada.leer()))
    }
    assert.ok(performance.now() - inicio < 400)
  })

  test('si muchas partes dicen ser la misma, deja de leer y lo avisa', () => {
    const partes = Array.from({ length: 300 }, (_, i) => ({ ruta: `parte${i}`, datos: 'x' }))
    const bytes = Uint8Array.from(armarOle([{ ruta: 'grande', datos: 'y'.repeat(300_000) }, ...partes]))
    const vista = new DataView(bytes.buffer)
    const inicio = (vista.getUint32(48, true) + 1) * 512
    const fichas = Array.from({ length: 302 }, (_, i) => inicio + i * 128)
    const letra = (ficha) => bytes[ficha]
    const grande = fichas.find((ficha) => letra(ficha) === 'g'.charCodeAt(0))
    for (const ficha of fichas.filter((una) => letra(una) === 'p'.charCodeAt(0))) {
      vista.setUint32(ficha + 116, vista.getUint32(grande + 116, true), true)
      vista.setUint32(ficha + 120, vista.getUint32(grande + 120, true), true)
    }
    const ole = leerOle(bytes)
    const leido = ole.entradas.reduce((total, entrada) => total + entrada.leer().length, 0)
    assert.equal(ole.agotado, true)
    assert.ok(leido < bytes.length * 4 + 4_400_000, `${leido}`)
  })

  test('un archivo cortado no hace fallar la lectura', () => {
    const entero = armarOle([{ ruta: 'WordDocument', datos: 'x'.repeat(5000) }])
    assert.doesNotThrow(() => leerOle(entero.subarray(0, 900))?.entradas.forEach((entrada) => entrada.leer()))
  })
})

describe('macros', () => {
  test('saca el código y deja afuera los atributos', () => {
    const ole = leerOle(armarMacros('Sub AutoOpen()\r\nMsgBox "hola"\r\nEnd Sub'))
    assert.equal(tieneMacros(ole), true)
    const codigo = codigoDeMacros(ole)
    assert.match(codigo, /Sub AutoOpen\(\)/)
    assert.doesNotMatch(codigo, /Attribute VB_Name/)
  })

  test('un documento sin macros', () => {
    const ole = leerOle(armarOle([{ ruta: 'WordDocument', datos: 'x' }]))
    assert.equal(tieneMacros(ole), false)
    assert.equal(codigoDeMacros(ole), '')
  })

  test('descomprimirVba lee lo que se repite y no se rompe con basura', () => {
    assert.equal(descomprimirVba(comprimirVba('hola '.repeat(900))), 'hola '.repeat(900))
    const deMicrosoft = Uint8Array.from([0x01, 0x03, 0xb0, 0x02, 0x61, 0x45, 0x00])
    assert.equal(descomprimirVba(deMicrosoft), 'a'.repeat(73))
    assert.equal(descomprimirVba(Uint8Array.of(9, 9, 9)), '')
  })
})
