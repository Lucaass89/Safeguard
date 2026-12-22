import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarExe, armarOle } from '../../eval/armarArchivos.js'
import { leerMsg } from './correoOutlook.js'

const ancho = (texto) => Uint8Array.from([...texto].flatMap((letra) => [letra.charCodeAt(0) & 0xff, letra.charCodeAt(0) >> 8]))
const propiedad = (id, texto, carpeta = '') => ({ ruta: `${carpeta}__substg1.0_${id}001F`, datos: ancho(texto) })

describe('leerMsg', () => {
  test('lee un correo guardado desde Outlook con su adjunto', () => {
    const adjunto = '__attach_version1.0_#00000000/'
    const correo = leerMsg(armarOle([
      propiedad('0037', 'Factura pendiente'),
      propiedad('1000', 'Mañana vence. Abrí el adjunto.'),
      propiedad('0C1A', 'Cobranzas'),
      propiedad('5D01', 'cobranzas@example.net'),
      propiedad('0E04', 'Ana'),
      propiedad('3707', 'factura.pdf.exe', adjunto),
      { ruta: `${adjunto}__substg1.0_37010102`, datos: armarExe() },
    ]))
    assert.equal(correo.asunto, 'Factura pendiente')
    assert.deepEqual(correo.de[0], { nombre: 'Cobranzas', email: 'cobranzas@example.net', dominio: 'example.net' })
    assert.equal(correo.texto, 'Mañana vence. Abrí el adjunto.')
    assert.equal(correo.adjuntos[0].nombre, 'factura.pdf.exe')
    assert.equal(correo.adjuntos[0].bytes[0], 0x4d)
  })

  test('usa las cabeceras del viaje si están, con sus controles', () => {
    const correo = leerMsg(armarOle([
      propiedad('007D', 'From: Banco <avisos@example.com>\r\nAuthentication-Results: x; spf=fail; dkim=none; dmarc=fail (p=REJECT)\r\nReply-To: otro@example.net\r\n\r\n'),
      propiedad('1000', 'hola'),
    ]))
    assert.equal(correo.de[0].email, 'avisos@example.com')
    assert.equal(correo.autenticacion.dmarc, 'fail')
    assert.equal(correo.responderA.email, 'otro@example.net')
  })

  test('lo que no es un correo de Outlook devuelve null', () => {
    assert.equal(leerMsg(new Uint8Array(900)), null)
    assert.equal(leerMsg(armarOle([{ ruta: 'WordDocument', datos: 'x' }])), null)
  })
})
