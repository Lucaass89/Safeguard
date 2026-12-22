import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarDocx, armarMacros, armarOle, armarXlsx, armarZip } from '../../eval/armarArchivos.js'
import { leerDocumentoOle, leerDocumentoZip, leerOneNote, leerRtf, leerXmlDeOffice, senalDeMacros, sinRepetir } from './documentosOffice.js'
import { leerZip } from './zip.js'

const ids = (leido) => (Array.isArray(leido) ? leido : leido.senales).map((senal) => senal.id)
const word = (bytes) => leerDocumentoZip(bytes, leerZip(bytes), 'docx')
const enlazar = (tipo, destino) => `<Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${tipo}" Target="${destino}" TargetMode="External"/>`

describe('senalDeMacros', () => {
  test('las que se activan solas y ejecutan algo son lo más grave', () => {
    assert.deepEqual(ids(senalDeMacros('Sub AutoOpen()\nShell "cmd /c calc"\nEnd Sub')), ['arc_macros_malas'])
    assert.deepEqual(ids(senalDeMacros('Sub Document_Open()\nMsgBox "hola"\nEnd Sub')), ['arc_macros_solas'])
    assert.deepEqual(ids(senalDeMacros('Sub Sumar()\nRange("A1") = 1\nEnd Sub')), ['arc_macros'])
    assert.deepEqual(ids(senalDeMacros('', { viejas: true })), ['arc_macros_viejas'])
  })
})

describe('Word, Excel y PowerPoint', () => {
  test('un documento común se lee y no marca nada', () => {
    const leido = word(armarDocx('Contrato de locación\nEntre las partes &amp; testigos'))
    assert.deepEqual(ids(leido), [])
    assert.equal(leido.texto, 'Contrato de locación\n\nEntre las partes & testigos')
  })

  test('macros malas y el pedido de habilitarlas', () => {
    const leido = word(armarDocx('Habilite el contenido para ver el documento', { macros: 'Sub AutoOpen()\r\nShell "powershell -w hidden"\r\nEnd Sub' }))
    assert.deepEqual(ids(leido), ['arc_macros_malas', 'arc_macros_enredadas', 'arc_pide_habilitar'])
  })

  test('una plantilla que se baja sola de internet', () => {
    assert.deepEqual(ids(word(armarDocx('Factura', { relaciones: enlazar('attachedTemplate', 'https://example.com/a.dotm') }))), ['arc_plantilla'])
    assert.deepEqual(ids(word(armarDocx('Factura', { relaciones: enlazar('oleObject', 'mhtml:https://example.com/a.html!x-usc:https://example.com/a.html') }))), ['arc_falla_office'])
  })

  test('un enlace común solo se anota', () => {
    const leido = word(armarDocx('Ver más', { relaciones: enlazar('hyperlink', 'https://example.com/a?b=1&amp;c=2') }))
    assert.deepEqual(ids(leido), [])
    assert.deepEqual(leido.enlaces, ['https://example.com/a?b=1&c=2'])
  })

  test('una planilla con un programa adentro', () => {
    const bytes = armarZip([
      { nombre: '[Content_Types].xml', datos: '<Types/>' },
      { nombre: 'xl/workbook.xml', datos: '<workbook/>' },
      { nombre: 'xl/embeddings/oleObject1.bin', datos: armarOle([{ ruta: '\u0001Ole10Native', datos: '\0\0\0\0\u0002\0factura.exe\0C:\\factura.exe\0' }]) },
    ])
    assert.deepEqual(ids(leerDocumentoZip(bytes, leerZip(bytes), 'xlsx')), ['arc_incrustado'])
  })

  test('una planilla común', () => {
    const bytes = armarXlsx(['Pintura', 'Total'])
    const leido = leerDocumentoZip(bytes, leerZip(bytes), 'xlsx')
    assert.deepEqual(ids(leido), [])
    assert.equal(leido.texto, 'Pintura\nTotal')
  })
})

describe('los formatos viejos', () => {
  test('un .doc con macros y uno con contraseña', () => {
    assert.deepEqual(ids(leerDocumentoOle(armarMacros('Sub AutoOpen()\r\nShell "cmd /c calc"\r\nEnd Sub'))), ['arc_macros_malas'])
    const cerrado = leerDocumentoOle(armarOle([{ ruta: 'EncryptedPackage', datos: 'x' }, { ruta: 'EncryptionInfo', datos: 'x' }]))
    assert.deepEqual(ids(cerrado), ['arc_doc_cifrado'])
    assert.equal(cerrado.cifrado, true)
  })

  test('un RTF con la falla del editor de ecuaciones', () => {
    const malo = '{\\rtf1{\\object\\objemb\\objupdate{\\*\\objdata 0105000002000000 0b000000 4571756174696f6e2e33 00}}}'
    assert.deepEqual(ids(leerRtf(new TextEncoder().encode(malo))), ['arc_ecuacion', 'arc_rtf_solo'])
    const comun = leerRtf(new TextEncoder().encode("{\\rtf1\\ansi Hola, me llamo Bego\\'f1a.\\par Chau}"))
    assert.deepEqual(ids(comun), [])
    assert.equal(comun.texto, 'Hola, me llamo Begoña.\nChau')
  })

  test('una nota de OneNote', () => {
    assert.deepEqual(ids(leerOneNote(new Uint8Array(200))), ['arc_onenote'])
  })

  test('un documento guardado como XML que ejecuta una orden', () => {
    assert.deepEqual(ids(leerXmlDeOffice('<w:instrText> DDEAUTO c:\\windows\\system32\\cmd.exe "/k calc" </w:instrText>')), ['arc_dde'])
    assert.deepEqual(ids(leerXmlDeOffice('<w:t>Hola</w:t>')), [])
  })
})

test('sinRepetir deja la primera de cada una', () => {
  assert.deepEqual(sinRepetir([{ id: 'a', peso: 1 }, { id: 'b' }, { id: 'a', peso: 2 }]), [{ id: 'a', peso: 1 }, { id: 'b' }])
})
