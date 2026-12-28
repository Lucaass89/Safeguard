import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarCorreo, armarPdf } from '../../eval/armarArchivos.js'
import { decodificarCabecera, deQuotedPrintable, leerAutenticacion, leerCorreo, leerDirecciones, leerPartes, reenviadoEn, separarCabeceras } from './correoMime.js'

const comoTexto = (bytes) => new TextDecoder().decode(bytes)

describe('leerCorreo', () => {
  test('lee las cabeceras, el HTML y los adjuntos de un .eml', () => {
    const correo = leerCorreo(armarCorreo({
      de: 'Atención al Cliente <ayuda@example.com>',
      asunto: 'Aviso: tu trámite está listo',
      html: '<p>Hola <b>Ana</b></p>',
      adjuntos: [{ nombre: 'resumen año 2026.pdf', tipo: 'application/pdf', datos: armarPdf() }, { nombre: 'logo.png', tipo: 'image/png', datos: 'xx', cid: 'logo1' }],
    }))
    assert.deepEqual(correo.de, [{ nombre: 'Atención al Cliente', email: 'ayuda@example.com', dominio: 'example.com' }])
    assert.equal(correo.asunto, 'Aviso: tu trámite está listo')
    assert.equal(correo.html, '<p>Hola <b>Ana</b></p>')
    assert.equal(correo.adjuntos[0].nombre, 'resumen año 2026.pdf')
    assert.equal(comoTexto(correo.adjuntos[0].bytes.subarray(0, 5)), '%PDF-')
    assert.equal(correo.imagenes[0].cid, 'logo1')
    assert.equal(correo.fecha.getUTCFullYear(), 2026)
  })

  test('si trae más partes de las que se leen, avisa que quedó incompleto', () => {
    const conPartes = (cuantas) => `From: Ana <ana@example.com>\r\nContent-Type: multipart/mixed; boundary="x"\r\n\r\n${Array.from({ length: cuantas }, (_, i) => `--x\r\nContent-Type: text/plain\r\n\r\nparte ${i}\r\n`).join('')}--x--\r\n`
    assert.equal(leerCorreo(conPartes(50)).incompleto, false)
    assert.equal(leerCorreo(conPartes(1100)).incompleto, true)
    assert.equal(leerPartes(conPartes(50)).partes.length, 50)
  })

  test('acepta el archivo como bytes, con letras viejas', () => {
    const fuente = 'From: Ana <ana@example.com>\r\nSubject: Hola\r\nContent-Type: text/plain; charset=iso-8859-1\r\nContent-Transfer-Encoding: 8bit\r\n\r\nMa\u00f1ana'
    assert.equal(leerCorreo(Uint8Array.from(fuente, (letra) => letra.charCodeAt(0))).texto, 'Mañana')
  })

  test('un .eml con los acentos sin codificar se lee igual que uno codificado', () => {
    const fuente = [
      'From: Banco Nación <avisos@example.com>',
      'To: Iñaki <ana@example.com>',
      'Subject: Verificá tu cuenta: acción',
      '  requerida — último aviso',
      'MIME-Version: 1.0',
      'Content-Type: multipart/mixed; boundary="x"',
      '',
      '--x',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: 8bit',
      '',
      'Ingresá tu contraseña',
      '--x',
      'Content-Type: application/pdf; name="liquidación.pdf"',
      'Content-Disposition: attachment; filename="liquidación de año.pdf"',
      '',
      '%PDF-1.4',
      '--x--',
    ].join('\r\n')
    const correo = leerCorreo(new TextEncoder().encode(fuente))
    assert.equal(correo.de[0].nombre, 'Banco Nación')
    assert.equal(correo.para[0].nombre, 'Iñaki')
    assert.equal(correo.asunto, 'Verificá tu cuenta: acción requerida — último aviso')
    assert.equal(correo.texto, 'Ingresá tu contraseña')
    assert.equal(correo.adjuntos[0].nombre, 'liquidación de año.pdf')
    assert.deepEqual(correo.de, leerCorreo(fuente).de)
  })

  test('también lee cabeceras viejas en Latin-1', () => {
    const fuente = 'From: Direcci\u00f3n <ana@example.com>\r\nSubject: A\u00f1o\r\n\r\nHola'
    const correo = leerCorreo(Uint8Array.from(fuente, (letra) => letra.charCodeAt(0)))
    assert.equal(correo.de[0].nombre, 'Dirección')
    assert.equal(correo.asunto, 'Año')
  })

  test('acepta lo que copia Gmail en español', () => {
    const correo = leerCorreo('De: Banco Prueba <avisos@example.com>\nPara: ana@example.com\nAsunto: Tu cuenta\n\nIngresá ahora')
    assert.equal(correo.de[0].email, 'avisos@example.com')
    assert.equal(correo.asunto, 'Tu cuenta')
    assert.equal(correo.texto.trim(), 'Ingresá ahora')
  })

  test('saltea la página que Gmail muestra arriba del original', () => {
    const correo = leerCorreo('Mensaje original\nID del mensaje <1@example.com>\nDescargar original  Copiar al portapapeles\nDelivered-To: ana@example.com\nFrom: x@example.net\nSubject: hola\n\nchau')
    assert.equal(correo.de[0].email, 'x@example.net')
  })

  test('sin cabeceras, busca quién escribe en las primeras líneas', () => {
    const correo = leerCorreo('Soporte Técnico <soporte@example.net>\npara mí\n\nTu casilla está llena.')
    assert.equal(correo.de[0].dominio, 'example.net')
    assert.equal(correo.deducido, true)
  })

  test('un reenviado dice quién lo mandó primero', () => {
    const correo = leerCorreo('From: Ana <ana@example.com>\nSubject: Fwd: Aviso\n\n---------- Forwarded message ---------\nDe: Banco <avisos@example.net>\nAsunto: Aviso\n\nIngresá ya')
    assert.equal(correo.reenviado.de.email, 'avisos@example.net')
    assert.equal(reenviadoEn('Hola, ¿cómo va?'), null)
  })

  test('toma los nombres de adjuntos que quedaron en el texto', () => {
    assert.deepEqual(leerCorreo('Mirá el comprobante\ncomprobante.pdf.exe\nSaludos').adjuntos.map((adjunto) => adjunto.nombre), ['comprobante.pdf.exe'])
  })

  test('cualquier cosa termina sin fallar', () => {
    for (const texto of ['', ' ', 'Content-Type: multipart/mixed; boundary="x"\n\n--x\n--x\n--x--', '\0\0\0', 'From:\nTo:\n\n', '=?UTF-8?B?zzz?=']) assert.doesNotThrow(() => leerCorreo(texto))
  })
})

test('decodificarCabecera junta palabras partidas en el medio de una letra', () => {
  assert.equal(decodificarCabecera('=?UTF-8?B?QcOxbyA=?= =?UTF-8?Q?nuevo_=C3=B1?='), 'Año nuevo ñ')
  assert.equal(decodificarCabecera('=?UTF-8?B?w4M=?= hola'), 'Ã hola')
  assert.equal(decodificarCabecera('=?utf-8?q?=C3?= =?utf-8?q?=B1?='), 'ñ')
})

test('deQuotedPrintable une las líneas cortadas', () => {
  assert.equal(comoTexto(deQuotedPrintable('Ma=C3=B1ana voy=\r\n a tu casa')), 'Mañana voy a tu casa')
})

test('leerDirecciones separa nombre y correo', () => {
  assert.deepEqual(leerDirecciones('"Banco, Aurora" <a@example.com>, b@example.net'), [{ nombre: 'Banco, Aurora', email: 'a@example.com', dominio: 'example.com' }])
  assert.deepEqual(leerDirecciones('a@example.com'), [{ nombre: '', email: 'a@example.com', dominio: 'example.com' }])
  assert.deepEqual(leerDirecciones('Solo un nombre'), [{ nombre: 'Solo un nombre', email: '', dominio: '' }])
  assert.deepEqual(leerDirecciones(''), [])
})

test('leerAutenticacion entiende los controles del correo', () => {
  const de = (linea) => leerAutenticacion(separarCabeceras(`Authentication-Results: mx.google.com; ${linea}\nFrom: a@example.com\n\n`).cabeceras)
  assert.deepEqual(de('dkim=pass header.i=@example.com; spf=pass smtp.mailfrom=x; dmarc=pass (p=REJECT) header.from=example.com'), { spf: 'pass', dkim: 'pass', dmarc: 'pass', politica: 'reject', hay: true })
  assert.deepEqual(de('dkim=fail; spf=softfail; dmarc=fail (p=NONE)'), { spf: 'softfail', dkim: 'fail', dmarc: 'fail', politica: 'none', hay: true })
  assert.equal(leerAutenticacion(new Map()).hay, false)
})
