import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { createCipheriv, createHash } from 'node:crypto'
import { describe, test } from 'node:test'
import CIFRADOS from '../../eval/datos/pdf_cifrados.json' with { type: 'json' }
import { cifrarAes, claveSinContrasena, descifrar, descifrarAes, md5, rc4, sha256, sha512, unir } from './pdfCifrado.js'
import { leerEstructura } from './pdfEstructura.js'

const hexa = (bytes) => Buffer.from(bytes).toString('hex')
const muestra = (largo, paso = 37) => Uint8Array.from({ length: largo }, (_, i) => (i * paso + largo) & 255)
const enBytes = (texto) => new TextEncoder().encode(texto)

describe('las cuentas dan lo mismo que las de Node', () => {
  const largos = [0, 1, 55, 56, 63, 64, 65, 111, 112, 119, 120, 127, 128, 129, 1000]
  const cuentas = { md5, sha256, sha512, sha384: (datos) => sha512(datos, { corto: true }) }
  for (const [nombre, cuenta] of Object.entries(cuentas)) {
    test(nombre, () => {
      for (const largo of largos) assert.equal(hexa(cuenta(muestra(largo))), createHash(nombre).update(muestra(largo)).digest('hex'), `${nombre} de ${largo} bytes`)
    })
  }

  test('AES de ida y de vuelta', () => {
    for (const largo of [16, 32]) {
      const clave = muestra(largo, 11)
      const inicio = muestra(16, 5)
      const datos = muestra(16 * 9, 3)
      const deNode = createCipheriv(`aes-${largo * 8}-cbc`, clave, inicio).setAutoPadding(false)
      const cifrado = Buffer.concat([deNode.update(datos), deNode.final()])
      assert.equal(hexa(cifrarAes(clave, inicio, datos)), hexa(cifrado))
      assert.equal(hexa(descifrarAes(clave, inicio, new Uint8Array(cifrado))), hexa(datos))
    }
  })

  test('RC4', () => {
    assert.equal(hexa(rc4(enBytes('Key'), enBytes('Plaintext'))), 'bbf316e8d940af0ad3')
  })
})

describe('un PDF cifrado que abre sin contraseña se lee entero', () => {
  for (const [nombre, texto] of Object.entries(CIFRADOS.archivos)) {
    const datos = leerEstructura(new Uint8Array(Buffer.from(texto, 'base64')))
    if (nombre.endsWith('con contraseña')) {
      test(`${nombre}: no se puede y lo dice`, () => {
        assert.equal(datos.cifrado, true)
        assert.ok(datos.adjuntos.every((adjunto) => adjunto.bytes === null))
      })
    } else {
      test(nombre, () => {
        assert.deepEqual([datos.cifrado, datos.incompleto], [false, false])
        assert.deepEqual(datos.enlaces, ['https://sitio.example.net/ver'])
        assert.deepEqual(datos.javascript.map((uno) => uno.codigo).sort(), ["app.launchURL('https://malo.example.net', true)", "this.submitForm('https://malo.example.net/x')"])
        assert.ok(datos.javascript.every((uno) => uno.clase === 'sale'))
        assert.deepEqual(datos.adjuntos.map((adjunto) => adjunto.nombre), ['factura.exe'])
        assert.equal(new TextDecoder().decode(datos.adjuntos[0].bytes), `MZ${'programa de prueba '.repeat(4)}`)
      })
    }
  }
})

test('con datos rotos no falla: da que no se puede abrir', () => {
  const vacia = { usuario: new Uint8Array(), duenio: new Uint8Array(), claveUsuario: new Uint8Array(), permisos: undefined, id: new Uint8Array(), conDatos: true, largo: Number.NaN }
  for (const revision of [2, 3, 4, 5, 6, undefined]) assert.equal(claveSinContrasena({ ...vacia, revision }), null)
  assert.equal(claveSinContrasena({ ...vacia, revision: 6, usuario: muestra(48), claveUsuario: muestra(32) }), null)
  assert.equal(descifrar(muestra(32), 'aes256', {}, muestra(20)).length, 0)
  assert.equal(descifrar(muestra(16), 'aes', { numero: 1, generacion: 0 }, muestra(50)).length <= 34, true)
  assert.deepEqual(descifrar(muestra(16), 'ninguno', {}, muestra(5)), muestra(5))
  assert.deepEqual(unir(Uint8Array.of(1), new Uint8Array(), Uint8Array.of(2, 3)), Uint8Array.of(1, 2, 3))
})
