import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { describe, test } from 'node:test'
import { armarIso, armarRar, armarTar } from '../../eval/armarArchivos.js'
import { esTar, leerDisco, leerGzip, leerRar, leerTar } from './comprimidos.js'

const comoTexto = (bytes) => new TextDecoder().decode(bytes)

describe('leerRar', () => {
  test('lista los nombres sin abrirlos', () => {
    const { entradas, cifrado } = leerRar(armarRar([{ nombre: 'factura.exe', datos: 'xx' }, { nombre: 'leeme.txt' }]))
    assert.deepEqual(entradas.map((entrada) => entrada.nombre), ['factura.exe', 'leeme.txt'])
    assert.equal(cifrado, false)
  })

  test('avisa si tiene contraseña', () => {
    assert.equal(leerRar(armarRar([{ nombre: 'factura.exe' }], { cifrado: true })).cifrado, true)
  })

  test('los RAR viejos también', () => {
    const nombre = 'virus.exe'
    const cabecera = new Uint8Array(32 + nombre.length)
    const vista = new DataView(cabecera.buffer)
    cabecera[2] = 0x74
    vista.setUint16(5, cabecera.length, true)
    vista.setUint32(11, 77, true)
    vista.setUint16(26, nombre.length, true)
    cabecera.set(new TextEncoder().encode(nombre), 32)
    const bytes = Uint8Array.from([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00, ...cabecera, ...new Uint8Array(20)])
    assert.deepEqual(leerRar(bytes).entradas, [{ nombre, tamano: 77 }])
  })
})

test('leerTar lista los archivos y dice dónde empieza cada uno', () => {
  const bytes = armarTar([{ nombre: 'a.txt', datos: 'hola' }, { nombre: 'b/c.sh', datos: 'x'.repeat(700) }])
  assert.equal(esTar(bytes), true)
  const { entradas } = leerTar(bytes)
  assert.deepEqual(entradas.map((entrada) => entrada.nombre), ['a.txt', 'b/c.sh'])
  assert.equal(comoTexto(bytes.subarray(entradas[0].desde, entradas[0].desde + entradas[0].tamano)), 'hola')
})

test('leerTar avisa si le falta el final', () => {
  const entero = armarTar([{ nombre: 'a.txt', datos: 'x'.repeat(3000) }, { nombre: 'b.txt', datos: 'y'.repeat(3000) }])
  assert.equal(leerTar(entero).incompleto, false)
  assert.equal(leerTar(entero.subarray(0, 4000)).incompleto, true)
})

test('leerGzip abre el contenido y dice si llegó hasta el final', () => {
  const entero = new Uint8Array(gzipSync('hola'))
  assert.equal(comoTexto(leerGzip(entero).datos), 'hola')
  assert.equal(leerGzip(entero).completo, true)
  assert.equal(leerGzip(new Uint8Array(gzipSync('hola '.repeat(5000))), { limite: 900 }).completo, false)
  assert.equal(leerGzip(Uint8Array.of(1, 2, 3)), null)
})

test('leerDisco lista lo que trae la imagen de disco', () => {
  const bytes = armarIso([{ nombre: 'FACTURA.EXE', datos: 'MZ' }, { nombre: 'LEEME.TXT', datos: 'hola' }])
  const { entradas, incompleto } = leerDisco(bytes)
  assert.equal(incompleto, false)
  assert.deepEqual(entradas.map((entrada) => entrada.nombre).sort(), ['FACTURA.EXE', 'LEEME.TXT'])
  const leeme = entradas.find((entrada) => entrada.nombre === 'LEEME.TXT')
  assert.equal(comoTexto(bytes.subarray(leeme.desde, leeme.desde + leeme.tamano)), 'hola')
})
