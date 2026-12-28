import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarDocx, armarExe, armarIso, armarOle, armarPdf, armarTar, armarXlsx, armarZip, unir } from '../../eval/armarArchivos.js'
import { extensionDe, idTipoReal, noCoincide, nombreLegible, tipoPorExtension, tipoPorId, tipoReal, trucosDelNombre } from './tipoArchivo.js'

const enBytes = (texto) => new TextEncoder().encode(texto)

describe('un correo se reconoce por sus cabeceras, empiece como empiece', () => {
  const resto = 'From: Ana <ana@example.com>\r\nSubject: hola\r\n\r\nchau'
  const comienzos = [
    'Authentication-Results: mx.example.com; spf=fail\r\n',
    'DKIM-Signature: v=1; a=rsa-sha256;\r\n\tb=abc123\r\n',
    'ARC-Seal: i=1; a=rsa-sha256; t=1\r\nARC-Message-Signature: i=1; a=rsa-sha256\r\n',
    'Received-SPF: fail\r\nReturn-Path: <x@example.com>\r\n',
    'Content-Type: text/plain\r\n',
    'From ana@example.com Tue Dec 01 10:00:00 2026\r\n',
  ]
  for (const comienzo of comienzos) {
    test(comienzo.split(/[: ]/)[0], () => {
      assert.equal(idTipoReal(enBytes(comienzo + resto), 'correo.eml'), 'eml')
      assert.equal(idTipoReal(enBytes(comienzo + resto), ''), 'eml')
    })
  }

  test('una nota con dos puntos no es un correo', () => {
    assert.equal(idTipoReal(enBytes('Date: mañana\nSubject: comprar pan\n\nLeche'), 'nota.txt'), 'texto')
    assert.equal(idTipoReal(enBytes('nombre: Ana\nfrom: Rosario\n'), 'datos.txt'), 'texto')
    assert.equal(idTipoReal(enBytes('Hola\nFrom: ana\nTo: beto'), 'nota.txt'), 'texto')
  })
})

describe('tipoReal mira los primeros bytes, no el nombre', () => {
  const casos = [
    ['exe', armarExe(), 'factura.pdf'],
    ['pdf', armarPdf(), 'foto.jpg'],
    ['docx', armarDocx('hola'), 'sin-extension'],
    ['xlsx', armarXlsx(), 'sin-extension'],
    ['zip', armarZip([{ nombre: 'a.txt', datos: 'a' }]), 'a.pdf'],
    ['apk', armarZip([{ nombre: 'AndroidManifest.xml', datos: 'x' }, { nombre: 'classes.dex', datos: 'x' }]), 'MODO.zip'],
    ['jar', armarZip([{ nombre: 'META-INF/MANIFEST.MF', datos: 'x' }, { nombre: 'Main.class', datos: 'x' }]), 'a.zip'],
    ['iso', armarIso([{ nombre: 'A.TXT', datos: 'a' }]), 'a.pdf'],
    ['gz', armarTar([{ nombre: 'a.txt', datos: 'a' }]), 'a.tar'],
    ['doc', armarOle([{ ruta: 'WordDocument', datos: 'x' }]), ''],
    ['png', Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10), 'a.exe'],
    ['jpg', Uint8Array.of(0xff, 0xd8, 0xff, 0xe0, 0, 0), ''],
    ['heic', unir(new Uint8Array(4), 'ftypheic', new Uint8Array(8)), ''],
    ['video', unir(new Uint8Array(4), 'ftypisom', new Uint8Array(8)), 'comprobante.jpg'],
    ['lnk', unir(Uint8Array.of(0x4c, 0, 0, 0, 0x01, 0x14, 0x02, 0), new Uint8Array(80)), 'factura.pdf'],
    ['html', enBytes('<!DOCTYPE html><html><body>hola</body></html>'), 'factura.txt'],
    ['svg', enBytes('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>'), 'logo.png'],
    ['eml', enBytes('From: Ana <ana@example.com>\nTo: Beto <beto@example.com>\nSubject: hola\n\nchau'), 'correo'],
    ['script', enBytes('WScript.Echo "hola"'), 'factura.vbs'],
    ['script', enBytes('#!/bin/bash\necho hola'), 'nota'],
    ['url', enBytes('[InternetShortcut]\nURL=https://example.com'), ''],
    ['reg', enBytes('Windows Registry Editor Version 5.00\n'), 'a.txt'],
    ['rdp', enBytes('screen mode id:i:2\nfull address:s:200.1.2.3\n'), 'x'],
    ['csv', enBytes('a;b;c\n1;2;3'), 'lista.csv'],
    ['texto', enBytes('Hola, ¿cómo estás?'), 'nota.txt'],
    ['vacio', new Uint8Array(), 'nada.pdf'],
    ['otro', Uint8Array.from({ length: 900 }, (_, i) => (i * 7) % 5), 'cosa.xyz'],
  ]
  for (const [esperado, bytes, nombre] of casos) {
    test(`${esperado} (${nombre || 'sin nombre'})`, () => assert.equal(idTipoReal(bytes, nombre), esperado))
  }

  test('lo que trae signos de control no es un texto, aunque casi todo se lea', () => {
    const conControl = unir('un texto que parece común '.repeat(30), Uint8Array.from({ length: 80 }, (_, i) => (i % 8) + 1))
    assert.equal(idTipoReal(conControl, 'nota.txt'), 'otro')
    assert.equal(idTipoReal(enBytes('renglón\tcon\ttabulaciones\r\ny otro renglón\f'), 'nota.txt'), 'texto')
  })

  test('cada tipo tiene un nombre que se puede leer y una clase', () => {
    assert.deepEqual(tipoReal(armarExe()), { id: 'exe', nombre: 'un programa de Windows', clase: 'programa' })
    assert.equal(tipoPorId('no-existe').id, 'otro')
  })
})

describe('lo que se parece a otra cosa', () => {
  const partes = (...nombres) => armarZip(nombres.map((nombre) => ({ nombre, datos: 'x' })))
  const xml = (resto) => enBytes(`<?xml version="1.0" encoding="UTF-8"?>\n${resto}`)

  test('un documento de LibreOffice o un libro se reconocen aunque sus partes vengan en otro orden', () => {
    assert.equal(idTipoReal(partes('content.xml', 'mimetype'), 'a.odt'), 'odt')
    assert.equal(idTipoReal(partes('META-INF/manifest.xml', 'content.xml'), 'a.odt'), 'odt')
    assert.equal(idTipoReal(partes('META-INF/container.xml', 'libro.opf'), 'a.epub'), 'epub')
    assert.equal(idTipoReal(partes('content.xml'), 'cosas.zip'), 'zip')
  })

  test('un XML con datos no es una página web', () => {
    assert.equal(idTipoReal(xml('<factura><title>Factura C</title><form>A</form><table>1</table></factura>'), 'factura.xml'), 'texto')
    assert.equal(idTipoReal(xml('<kml xmlns="http://www.opengis.net/kml/2.2"><Document><a>1</a></Document></kml>'), 'mapa.kml'), 'texto')
  })

  test('pero una página escrita en XML sí', () => {
    assert.equal(idTipoReal(xml('<html xmlns="http://www.w3.org/1999/xhtml"><body>hola</body></html>'), 'a.xhtml'), 'html')
    assert.equal(idTipoReal(xml('<x:script xmlns:x="http://www.w3.org/1999/xhtml">alert(1)</x:script>'), 'a.xml'), 'html')
    assert.equal(idTipoReal(xml('<?xml-stylesheet type="text/xsl" href="#hoja"?><datos/>'), 'a.xml'), 'html')
    assert.equal(idTipoReal(xml('<urlset xmlns:xhtml="http://www.w3.org/1999/xhtml"><xhtml:link rel="alternate" href="https://example.com/en"/></urlset>'), 'sitemap.xml'), 'texto')
  })

  test('una etiqueta que empieza igual que otra no es una página', () => {
    assert.equal(idTipoReal(enBytes('usá <abbr> o <tablero> según el caso'), 'nota.txt'), 'texto')
  })

  test('una página guardada en un solo archivo no es un correo', () => {
    const guardada = 'From: <Saved by Blink>\r\nSubject: Inicio\r\nMIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="x"\r\n\r\n--x\r\n'
    assert.equal(idTipoReal(enBytes(guardada), 'pagina.mhtml'), 'mht')
    assert.equal(idTipoReal(enBytes('MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="x"\r\n\r\n--x\r\n'), 'planilla.xls'), 'mht')
    assert.equal(idTipoReal(enBytes('From: Ana <ana@example.com>\r\nTo: Beto <beto@example.com>\r\nContent-Type: multipart/related; boundary="x"\r\n\r\n--x\r\n'), 'aviso.eml'), 'eml')
    assert.equal(noCoincide(tipoPorId('xls'), tipoPorId('mht')), false)
  })

  test('un pedazo de una agenda o de un contacto se reconoce por el nombre', () => {
    assert.equal(idTipoReal(enBytes('BEGIN:VEVENT\r\nSUMMARY:Turno\r\nEND:VEVENT'), 'turno.ics'), 'ics')
    assert.equal(idTipoReal(enBytes('FN:Ana\r\nTEL:123'), 'ana.vcf'), 'vcf')
  })
})

describe('extensión y nombre', () => {
  test('extensionDe toma la última y saca lo que sobra', () => {
    assert.equal(extensionDe('Factura.PDF'), 'pdf')
    assert.equal(extensionDe('carpeta.vieja/archivo'), '')
    assert.equal(extensionDe('factura.pdf.exe. '), 'exe')
    assert.equal(extensionDe(null), '')
  })

  test('tipoPorExtension conoce los que se ejecutan', () => {
    for (const nombre of ['a.exe', 'a.scr', 'a.apk', 'a.msi', 'a.jar']) assert.equal(tipoPorExtension(nombre).clase, 'programa', nombre)
    for (const nombre of ['a.lnk', 'a.bat', 'a.vbs', 'a.hta', 'a.ps1', 'a.rdp']) assert.equal(tipoPorExtension(nombre).clase, 'orden', nombre)
    assert.equal(tipoPorExtension('a.inventada'), null)
  })

  test('encuentra los trucos para esconder qué es', () => {
    assert.equal(trucosDelNombre('comprobante.pdf.exe').dobleExtension, true)
    assert.equal(trucosDelNombre('foto.jpg                .scr').espacios, true)
    assert.equal(trucosDelNombre('factura\u202efdp.exe').alReves, true)
    assert.deepEqual(trucosDelNombre('informe.final.pdf'), { alReves: false, dobleExtension: false, espacios: false })
    assert.equal(trucosDelNombre('backup.2026.zip').dobleExtension, false)
  })

  test('nombreLegible saca lo invisible y no deja que un nombre eterno tape la pantalla', () => {
    assert.equal(nombreLegible('factura\u202efdp.exe'), 'facturafdp.exe')
    assert.equal(nombreLegible('foto.jpg          .scr'), 'foto.jpg … .scr')
    assert.equal(nombreLegible('a'.repeat(500)).length, 120)
  })
})

test('noCoincide marca un disfraz, pero no dos formas de lo mismo', () => {
  const tipo = (id) => tipoPorId(id)
  assert.equal(noCoincide(tipo('pdf'), tipo('exe')), true)
  assert.equal(noCoincide(tipo('jpg'), tipo('html')), true)
  assert.equal(noCoincide(tipo('doc'), tipo('docx')), false)
  assert.equal(noCoincide(tipo('xls'), tipo('html')), false)
  assert.equal(noCoincide(tipo('jpg'), tipo('png')), false)
  assert.equal(noCoincide(tipo('zip'), tipo('apk')), false)
  assert.equal(noCoincide(tipo('zip'), tipo('texto')), true)
  assert.equal(noCoincide(tipo('jar'), tipo('texto')), false)
  assert.equal(noCoincide(null, tipo('exe')), false)
  assert.equal(noCoincide(tipo('pdf'), tipo('otro')), false)
})
