import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { deflateSync } from 'node:zlib'
import { armarDocx, armarExe, armarMacros, armarOle, armarXlsx, armarZip, unir } from '../../eval/armarArchivos.js'
import { leerDocumentoLibre, leerDocumentoOle, leerDocumentoZip, leerLibrePlano, leerLibro, leerOneNote, leerRtf, leerXmlDeOffice, senalDeMacros, senalesDeProyecto, sinRepetir } from './documentosOffice.js'
import { leerZip } from './zip.js'

const ids = (leido) => (Array.isArray(leido) ? leido : leido.senales).map((senal) => senal.id)
const word = (bytes) => leerDocumentoZip(bytes, leerZip(bytes), 'docx')
const conCuerpo = (cuerpo, otras = {}) => armarZip(Object.entries({ '[Content_Types].xml': '<Types/>', 'word/document.xml': `<w:document><w:body>${cuerpo}</w:body></w:document>`, ...otras }).map(([nombre, datos]) => ({ nombre, datos })))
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

  test('un enlace que en vez de abrir un sitio ejecuta una orden', () => {
    const leido = word(armarDocx('Ver más', { relaciones: enlazar('hyperlink', 'file:///C:\\Windows\\System32\\cmd.exe /c calc') }))
    assert.deepEqual(ids(leido), ['arc_dde'])
    assert.match(leido.senales[0].texto, /Uno de sus enlaces ejecuta una orden/)
    assert.deepEqual(ids(word(armarDocx('Ver más', { relaciones: enlazar('hyperlink', 'file:///C:\\Users\\Ana\\cmdr.pdf') }))), [])
  })

  test('las órdenes de un campo no se leen como parte del texto', () => {
    const partido = '<w:p><w:r><w:t>Total </w:t></w:r><w:r><w:instrText> HYPERLINK "https://exa</w:instrText></w:r><w:r><w:instrText>mple.com/a" </w:instrText></w:r><w:r><w:t>a pagar</w:t></w:r></w:p>'
    const leido = word(conCuerpo(partido))
    assert.equal(leido.texto, 'Total a pagar')
    assert.deepEqual(leido.enlaces, ['https://example.com/a'])
  })

  test('un campo que ejecuta una orden, aunque esté en el pie o partido en pedazos', () => {
    const orden = '<w:p><w:r><w:instrText>DDEA</w:instrText></w:r><w:r><w:instrText>UTO c:\\windows\\system32\\cmd.exe "/k calc"</w:instrText></w:r></w:p>'
    assert.deepEqual(ids(word(conCuerpo(orden))), ['arc_dde'])
    assert.deepEqual(ids(word(conCuerpo('', { 'word/footer1.xml': `<w:ftr>${orden}</w:ftr>` }))), ['arc_dde'])
  })

  test('el autor, los estilos y las fuentes no se leen como si fueran el documento', () => {
    const leido = word(conCuerpo('<w:p><w:r><w:t>Hola</w:t></w:r></w:p>', { 'word/styles.xml': '<w:styles><w:p><w:t>estilo</w:t></w:p></w:styles>', 'word/fontTable.xml': '<w:fonts><w:p><w:t>letra</w:t></w:p></w:fonts>' }))
    assert.equal(leido.texto, 'Hola')
  })

  test('un documento metido adentro de otro queda para abrirlo aparte', () => {
    const leido = word(conCuerpo('', { 'word/embeddings/Hoja.xlsx': armarXlsx(['Total']) }))
    assert.deepEqual(ids(leido), [])
    assert.deepEqual(leido.adentro.map((uno) => uno.nombre), ['Hoja.xlsx'])
  })

  test('un programa suelto entre las partes de un documento', () => {
    assert.deepEqual(ids(word(conCuerpo('<w:p><w:r><w:t>Hola</w:t></w:r></w:p>', { 'word/media/foto.exe': armarExe() }))), ['arc_incrustado'])
  })

  test('una fórmula de matemática no marca nada y una armada para la falla, sí', () => {
    const conFormula = (cola) => conCuerpo('', { 'word/embeddings/oleObject1.bin': armarOle([{ ruta: 'Equation Native', datos: unir(Uint8Array.of(0x1c), new Uint8Array(27), Uint8Array.of(3, 1, 1, 3, 0x0a, 8, 0x81, 0), cola, Uint8Array.of(0)) }]) })
    assert.deepEqual(ids(word(conFormula('Times New Roman'))), [])
    assert.deepEqual(ids(word(conFormula('A'.repeat(60)))), ['arc_ecuacion'])
    assert.deepEqual(ids(word(conFormula('cmd /c calc'))), ['arc_ecuacion'])
  })

  test('una planilla binaria muestra su texto y sus enlaces', () => {
    const deDos = Uint8Array.from([...'https://example.com/a'].flatMap((letra) => [letra.charCodeAt(0), 0]))
    const bytes = armarZip([
      { nombre: '[Content_Types].xml', datos: '<Types/>' },
      { nombre: 'xl/workbook.bin', datos: 'x' },
      { nombre: 'xl/sharedStrings.bin', datos: unir(new Uint8Array(12), deDos, new Uint8Array(4)) },
    ])
    const leido = leerDocumentoZip(bytes, leerZip(bytes), 'xlsx')
    assert.deepEqual(leido.enlaces, ['https://example.com/a'])
    assert.equal(leido.ilegible, false)
  })

  test('una planilla común', () => {
    const bytes = armarXlsx(['Pintura', 'Total'])
    const leido = leerDocumentoZip(bytes, leerZip(bytes), 'xlsx')
    assert.deepEqual(ids(leido), [])
    assert.equal(leido.texto, 'Pintura\nTotal')
  })
})

test('un documento al que le falta lo principal o vino cortado no se da por leído', () => {
  const sinLibro = armarZip([{ nombre: '[Content_Types].xml', datos: '<Types/>' }, { nombre: 'xl/sharedStrings.xml', datos: '<sst/>' }])
  assert.equal(leerDocumentoZip(sinLibro, leerZip(sinLibro), 'xlsx').ilegible, true)
  const entero = armarDocx('Contrato')
  assert.equal(word(entero).ilegible, false)
  const cortado = entero.subarray(0, entero.length - 80)
  assert.equal(leerDocumentoZip(cortado, leerZip(cortado), 'docx').ilegible, true)
})

describe('LibreOffice y libros electrónicos', () => {
  const contenido = (adentro) => `<office:document-content>${adentro}</office:document-content>`
  const libre = (partes) => {
    const bytes = armarZip([{ nombre: 'mimetype', datos: 'application/vnd.oasis.opendocument.text', comprimir: false }, ...partes])
    return leerDocumentoLibre(bytes, leerZip(bytes))
  }

  test('un documento común se lee con sus enlaces', () => {
    const leido = libre([{ nombre: 'content.xml', datos: contenido('<text:p>Hola <text:a xlink:href="https://example.com/a?b=1&amp;c=2">acá</text:a></text:p><text:h>Chau</text:h>') }])
    assert.deepEqual(ids(leido), [])
    assert.equal(leido.texto, 'Hola acá\n\nChau')
    assert.deepEqual(leido.enlaces, ['https://example.com/a?b=1&c=2'])
    assert.equal(leido.ilegible, false)
  })

  test('macros que se activan al abrirlo', () => {
    const macro = { nombre: 'Basic/Standard/Module1.xml', datos: '<script:module>Sub Main\nShell(&quot;cmd /c calc&quot;)\nEnd Sub</script:module>' }
    const alAbrir = contenido('<script:event-listener script:language="ooo:script" script:event-name="dom:load" xlink:href="vnd.sun.star.script:Standard.Module1.Main"/>')
    assert.deepEqual(ids(libre([{ nombre: 'content.xml', datos: alAbrir }, macro])), ['arc_macros_malas'])
    assert.deepEqual(ids(libre([{ nombre: 'content.xml', datos: contenido('') }, { ...macro, datos: '<script:module>Sub Sumar\nEnd Sub</script:module>' }])), ['arc_macros'])
    assert.deepEqual(ids(libre([{ nombre: 'content.xml', datos: contenido('') }, { nombre: 'Basic/Standard/script-lb.xml', datos: '<x/>' }])), [])
  })

  test('algo que trae solo de otra computadora', () => {
    assert.deepEqual(ids(libre([{ nombre: 'content.xml', datos: contenido('<draw:floating-frame xlink:href="https://example.com/a.html"/>') }])), ['arc_plantilla'])
    assert.deepEqual(ids(libre([{ nombre: 'content.xml', datos: contenido('<draw:object xlink:href="./Object 1"/>') }])), [])
  })

  test('con contraseña no se puede mirar', () => {
    const leido = libre([{ nombre: 'META-INF/manifest.xml', datos: '<manifest:file-entry><manifest:encryption-data/></manifest:file-entry>' }, { nombre: 'content.xml', datos: 'xxxx' }])
    assert.deepEqual(ids(leido), ['arc_doc_cifrado'])
    assert.equal(leido.cifrado, true)
  })

  test('guardado en un solo archivo, sin comprimir, se lee igual', () => {
    const plano = (adentro) => leerLibrePlano(`<?xml version="1.0"?><office:document>${adentro}</office:document>`)
    const comun = plano('<text:p>Hola <text:a xlink:href="https://example.com/a">acá</text:a></text:p><draw:image><office:binary-data>aHR0cHM6Ly9leGFtcGxl</office:binary-data></draw:image>')
    assert.deepEqual([ids(comun), comun.texto, comun.enlaces], [[], 'Hola acá', ['https://example.com/a']])
    const macro = '<script:source-code>Sub Main\nShell(&quot;cmd /c calc&quot;)\nEnd Sub</script:source-code>'
    assert.deepEqual(ids(plano(`<script:event-listener script:event-name="dom:load" xlink:href="vnd.sun.star.script:a"/>${macro}`)), ['arc_macros_malas'])
  })

  test('una imagen que se trae de internet no es un enlace que se toque', () => {
    assert.deepEqual(libre([{ nombre: 'content.xml', datos: contenido('<text:p>Hola</text:p><draw:image xlink:href="https://example.com/logo.png"/>') }]).enlaces, [])
  })

  test('un libro electrónico', () => {
    const libro = (partes) => {
      const bytes = armarZip([{ nombre: 'mimetype', datos: 'application/epub+zip', comprimir: false }, ...partes])
      return leerLibro(bytes, leerZip(bytes))
    }
    const comun = libro([{ nombre: 'texto/uno.xhtml', datos: '<a href="https://example.com/nota">nota</a>' }, { nombre: 'guion.js', datos: 'x' }])
    assert.deepEqual([ids(comun), comun.enlaces, comun.ilegible], [[], ['https://example.com/nota'], false])
    assert.deepEqual(ids(libro([{ nombre: 'texto/abrir.exe', datos: 'MZ' }])), ['arc_incrustado'])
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

  test('un RTF con un programa adentro', () => {
    const paquete = [...'\0\0\0\u0002\0factura.exe\0C:\\factura.exe\0'].map((letra) => letra.charCodeAt(0).toString(16).padStart(2, '0')).join('')
    const malo = `{\\rtf1{\\object\\objemb{\\*\\objdata 01050000020000000800000 05061636b61676500${paquete}}}}`
    assert.deepEqual(ids(leerRtf(new TextEncoder().encode(malo))), ['arc_incrustado'])
  })

  test('un RTF con un documento de Word adentro lo deja para abrirlo aparte', () => {
    const documento = armarOle([{ ruta: 'WordDocument', datos: 'Hola' }])
    const enHexa = [...documento].map((byte) => byte.toString(16).padStart(2, '0')).join('')
    const leido = leerRtf(new TextEncoder().encode(`{\\rtf1{\\object\\objemb{\\*\\objdata 0105000002000000${enHexa}}}}`))
    assert.deepEqual(ids(leido), [])
    assert.deepEqual(leido.adentro.map((uno) => uno.bytes.length), [documento.length])
  })

  test('el campo de un RTF que ejecuta una orden', () => {
    assert.deepEqual(ids(leerRtf(new TextEncoder().encode('{\\rtf1{\\field{\\*\\fldinst {\\b DDE}{\\b AUTO c:\\\\windows\\\\cmd.exe "/k calc"}}}}'))), ['arc_dde'])
  })

  test('un RTF enorme se lee hasta donde se puede y lo dice', () => {
    const renglon = 'un renglón común de un texto largo. '
    assert.equal(leerRtf(new TextEncoder().encode(`{\\rtf1 ${renglon.repeat(1000)}}`)).ilegible, false)
    assert.equal(leerRtf(new TextEncoder().encode(`{\\rtf1 ${renglon.repeat(90_000)}}`)).ilegible, true)
    const conFoto = `{\\rtf1 Hola{\\pict\\pngblip ${'89504e470d0a1a0a\r\n'.repeat(300_000)}}}`
    assert.equal(leerRtf(new TextEncoder().encode(conFoto)).ilegible, false)
  })

  test('las macros de un Word guardado como página web', () => {
    const activo = (codigo) => ({ bytes: unir('ActiveMime', new Uint8Array(40), new Uint8Array(deflateSync(armarMacros(codigo)))) })
    assert.deepEqual(ids(senalesDeProyecto([{ bytes: new Uint8Array(4) }, activo('Sub AutoOpen()\r\nShell "cmd /c calc"\r\nEnd Sub')])), ['arc_macros_malas'])
    assert.deepEqual(ids(senalesDeProyecto([{ bytes: unir('ActiveMime', new Uint8Array(90)) }])), ['arc_macros'])
    assert.deepEqual(senalesDeProyecto([{ bytes: new TextEncoder().encode('<html></html>') }]), [])
  })

  test('una nota de OneNote', () => {
    assert.deepEqual(ids(leerOneNote(new Uint8Array(200))), ['arc_onenote'])
    const sello = Uint8Array.from([0xe7, 0x16, 0xe3, 0xbd, 0x65, 0x26, 0x11, 0x45, 0xa4, 0xc4, 0x8d, 0x4d, 0x0b, 0x7a, 0x9e, 0xac])
    const conAlgo = (adentro) => unir(new Uint8Array(100), sello, new Uint8Array(20), adentro)
    assert.deepEqual(ids(leerOneNote(conAlgo(armarExe()))), ['arc_incrustado'])
    assert.deepEqual(ids(leerOneNote(conAlgo('Set x = CreateObject("WScript.Shell")\r\nx.Run "cmd /c calc"'))), ['arc_incrustado'])
    assert.deepEqual(ids(leerOneNote(conAlgo('una nota común de la reunión'))), ['arc_onenote'])
  })

  test('un documento guardado como XML que ejecuta una orden', () => {
    assert.deepEqual(ids(leerXmlDeOffice('<w:instrText> DDEAUTO c:\\windows\\system32\\cmd.exe "/k calc" </w:instrText>')), ['arc_dde'])
    assert.deepEqual(ids(leerXmlDeOffice('<w:t>Hola</w:t>')), [])
    assert.deepEqual(ids(leerXmlDeOffice('<Cell ss:Formula="=cmd|\' /c calc\'!A1"/>')), ['arc_dde'])
    assert.deepEqual(ids(leerXmlDeOffice('<Cell ss:Formula="=SUM(A1:A3)"/>')), [])
  })
})

test('sinRepetir deja la primera de cada una', () => {
  assert.deepEqual(sinRepetir([{ id: 'a', peso: 1 }, { id: 'b' }, { id: 'a', peso: 2 }]), [{ id: 'a', peso: 1 }, { id: 'b' }])
})
