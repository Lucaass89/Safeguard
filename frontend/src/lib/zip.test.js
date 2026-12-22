import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarZip, unir } from '../../eval/armarArchivos.js'
import { lector, leerZip, sacarDelZip } from './zip.js'

const comoTexto = (bytes) => new TextDecoder().decode(bytes)

describe('leerZip', () => {
  test('dice qué trae adentro y saca cada archivo, comprimido o no', () => {
    const bytes = armarZip([
      { nombre: 'hola.txt', datos: 'Hola '.repeat(200) },
      { nombre: 'fotos/año nuevo.txt', datos: 'sin comprimir', comprimir: false },
    ])
    const { entradas, cifrado, incompleto, total } = leerZip(bytes)
    assert.deepEqual(entradas.map((entrada) => entrada.nombre), ['hola.txt', 'fotos/año nuevo.txt'])
    assert.equal(cifrado, false)
    assert.equal(incompleto, false)
    assert.equal(total, 1013)
    assert.equal(comoTexto(sacarDelZip(bytes, entradas[0])), 'Hola '.repeat(200))
    assert.equal(comoTexto(sacarDelZip(bytes, entradas[1])), 'sin comprimir')
  })

  test('avisa cuando tiene contraseña y no intenta abrirlo', () => {
    const bytes = armarZip([{ nombre: 'factura.exe', datos: 'xxxxxxxxxxxx', cifrada: true, comprimir: false }])
    const { entradas, cifrado } = leerZip(bytes)
    assert.equal(cifrado, true)
    assert.equal(sacarDelZip(bytes, entradas[0]), null)
  })

  test('lee uno con otra cosa pegada adelante', () => {
    const bytes = unir('basura adelante', armarZip([{ nombre: 'a.txt', datos: 'contenido' }]))
    const { entradas } = leerZip(bytes)
    assert.equal(comoTexto(sacarDelZip(bytes, entradas[0])), 'contenido')
  })

  test('si le cortaron el final, igual lee lo que quedó', () => {
    const entero = armarZip([{ nombre: 'a.txt', datos: 'uno' }, { nombre: 'b.txt', datos: 'dos' }])
    const { entradas, incompleto } = leerZip(entero.subarray(0, entero.length - 60))
    assert.equal(incompleto, true)
    assert.ok(entradas.some((entrada) => entrada.nombre === 'a.txt'))
  })

  test('no pasa del límite al sacar un archivo', () => {
    const bytes = armarZip([{ nombre: 'grande.txt', datos: 'a'.repeat(100_000) }])
    assert.ok(sacarDelZip(bytes, leerZip(bytes).entradas[0], { limite: 500 }).length <= 500)
  })
})

test('lector no se pasa del final', () => {
  const leer = lector(Uint8Array.of(1, 2, 3))
  assert.equal(leer.u16(0), 0x0201)
  assert.equal(leer.u32(0), 0)
  assert.equal(leer.u8(9), 0)
})
