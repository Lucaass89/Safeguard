import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { armarApk, armarExe, armarOle, armarXlsx, armarZip, unir } from '../../eval/armarArchivos.js'
import APK_PROPIOS from '../data/apkPropios.json' with { type: 'json' }
import { analizarArchivoLeido, huellaDe, leerArchivo, LIMITE_ARCHIVO } from './analisisArchivo.js'

const carpeta = new URL('../../public/app/', import.meta.url)

async function revisar(nombre, contenido, extras = {}) {
  const datos = await leerArchivo(new File([contenido], nombre))
  return analizarArchivoLeido({ ...datos, huella: await huellaDe(datos.bytes), ...extras })
}

describe('las apps de SafeGuard', () => {
  test('cada APK que publicamos está en la lista con su huella', async () => {
    const apks = readdirSync(carpeta).filter((nombre) => nombre.endsWith('.apk'))
    assert.ok(apks.length > 0)
    for (const nombre of apks) {
      const huella = await huellaDe(new Uint8Array(readFileSync(new URL(nombre, carpeta))))
      assert.equal(APK_PROPIOS[huella], nombre.match(/-(\d+(?:\.\d+)+)\.apk$/)[1], `Falta ${nombre} en src/data/apkPropios.json: ${huella}`)
    }
  })

  test('la nuestra da verde aunque le cambien el nombre; una que la imita, rojo', async () => {
    const [propia] = readdirSync(carpeta).filter((nombre) => nombre.endsWith('.apk'))
    const buena = await revisar('cualquiera.apk', readFileSync(new URL(propia, carpeta)))
    assert.equal(buena.nivel, 'verde')
    assert.match(buena.motivos[0], /app de SafeGuard/)
    const falsa = await revisar('safeguard-1.8.apk', armarApk({ paquete: 'com.safeguard.app', version: '1.8' }))
    assert.equal(falsa.nivel, 'rojo')
  })
})

describe('analizarArchivoLeido', () => {
  test('cuenta qué es, qué dice ser y qué trae adentro', async () => {
    const resultado = await revisar('fotos.zip', armarZip([{ nombre: 'foto.jpg.exe', datos: armarExe() }, { nombre: 'leeme.txt', datos: 'hola' }]))
    assert.equal(resultado.contenido, 'archivo')
    assert.equal(resultado.nivel, 'rojo')
    assert.equal(resultado.archivo.tipo, 'un archivo comprimido')
    assert.deepEqual(resultado.archivo.adentro.map(({ nombre, nivel }) => [nombre, nivel]), [['foto.jpg.exe', 'rojo'], ['leeme.txt', 'verde']])
    assert.match(resultado.archivo.huella, /^[0-9a-f]{64}$/)
  })

  test('un disfraz queda anotado', async () => {
    const resultado = await revisar('factura.pdf', armarExe())
    assert.equal(resultado.archivo.disfrazado, true)
    assert.equal(resultado.archivo.esperado, 'un PDF')
    assert.equal(resultado.archivo.tipo, 'un programa de Windows')
    assert.equal(resultado.archivo.ejecutable, true)
  })

  test('una planilla común da verde y explica qué se miró', async () => {
    const resultado = await revisar('gastos.xlsx', armarXlsx())
    assert.equal(resultado.nivel, 'verde')
    assert.deepEqual(resultado.motivos, ['No trae macros, programas escondidos ni enlaces raros.'])
  })

  test('un chat exportado que pide el código se lee como un mensaje', async () => {
    const resultado = await revisar('chat.txt', 'Hola, soy del banco. Pasame el código de 6 dígitos que te llegó por SMS para cancelar la compra.')
    assert.equal(resultado.nivel, 'rojo')
    assert.ok(resultado.pide.includes('codigo'))
  })

  test('el QR de una imagen se revisa como un enlace', async () => {
    const imagen = readFileSync(new URL('../../public/compartir.png', import.meta.url))
    const mala = await revisar('promo.png', imagen, { codigos: [{ texto: 'http://banco-galicia-verificar.xyz/login' }] })
    assert.equal(mala.nivel, 'rojo')
    assert.equal(mala.enlaces.length, 1)
    const comun = await revisar('captura.png', imagen)
    assert.equal(comun.nivel, 'verde')
    assert.match(comun.motivos.at(-1), /captura de un chat/)
  })

  test('la captura de un QR que entrega la cuenta de Telegram da rojo', async () => {
    const imagen = readFileSync(new URL('../../public/compartir.png', import.meta.url))
    const mala = await revisar('sorteo.png', imagen, { codigos: [{ texto: 'tg://login?token=AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA' }] })
    assert.equal(mala.nivel, 'rojo')
    assert.ok(mala.senales.some((senal) => senal.id === 'arc_qr_acceso' && senal.puntos > 0))
    assert.match(mala.motivos.join(' '), /Telegram/)
  })

  test('una foto que no se pudo abrir queda sin verificar y dice qué hacer', async () => {
    const imagen = readFileSync(new URL('../../public/compartir.png', import.meta.url))
    const cerrada = await revisar('foto.heic', imagen, { codigos: null })
    assert.equal(cerrada.nivel, 'gris')
    assert.ok(cerrada.senales.some((senal) => senal.id === 'arc_foto_cerrada'))
    assert.match(cerrada.motivos.join(' '), /JPG o PNG/)
    assert.equal((await revisar('foto.png', imagen, { codigos: [] })).nivel, 'verde')
  })

  test('un archivo vacío no da verde', async () => {
    for (const nombre of ['resumen.pdf', 'foto.jpg', 'nota.txt', 'nada']) {
      const resultado = await revisar(nombre, new Uint8Array())
      assert.equal(resultado.nivel, 'gris', nombre)
      assert.match(resultado.motivos[0], /llegó vacío/, nombre)
    }
  })

  test('de un comprimido que trae algo que no se pudo abrir dice cuál es', async () => {
    const resultado = await revisar('fotos.zip', armarZip([{ nombre: 'leeme.txt', datos: 'hola' }, { nombre: 'cosas.7z', datos: Uint8Array.of(0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c, 0, 4, 1, 2, 3) }]))
    assert.equal(resultado.nivel, 'gris')
    assert.match(resultado.motivos.join(' '), /cosas\.7z\) que no pudimos mirar/)
  })

  test('lo que no reconocemos queda sin verificar', async () => {
    const resultado = await revisar('cosa.xyz', Uint8Array.from({ length: 900 }, (_, i) => (i * 7) % 5))
    assert.equal(resultado.nivel, 'gris')
    assert.match(resultado.motivos[0], /No reconocemos/)
  })
})

test('un archivo enorme se mira solo al principio y se avisa', async () => {
  const pedidos = []
  const enorme = { name: 'video.mp4', size: LIMITE_ARCHIVO + 1, slice: (desde, hasta) => { pedidos.push([desde, hasta]); return new Blob([new Uint8Array(100)]) } }
  const datos = await leerArchivo(enorme)
  assert.equal(datos.entero, false)
  assert.equal(pedidos.length, 1)
  const resultado = analizarArchivoLeido(datos)
  assert.notEqual(resultado.nivel, 'verde')
  assert.ok(resultado.motivos.some((motivo) => /miramos solo el principio/.test(motivo)))
})

const MALO = 'http://galicia-validar.xyz/login'
const deDosBytes = (texto) => Uint8Array.from([...texto].flatMap((letra) => [letra.charCodeAt(0) & 255, letra.charCodeAt(0) >> 8]))
const comprimido = (partes) => armarZip(Object.entries(partes).map(([nombre, datos]) => ({ nombre, datos })))
const deOffice = (partes) => comprimido({ '[Content_Types].xml': '<Types/>', ...partes })
const deWord = (cuerpo, partes = {}) => deOffice({ 'word/document.xml': `<w:document><w:body><w:p><w:r><w:t>Te paso el documento que me pediste</w:t></w:r></w:p>${cuerpo}</w:body></w:document>`, ...partes })
const deExcel = (partes) => deOffice({ 'xl/workbook.xml': '<workbook/>', 'xl/sharedStrings.xml': '<sst><si><t>Total</t></si></sst>', ...partes })
const libre = (tipo, partes) => armarZip([{ nombre: 'mimetype', datos: `application/vnd.oasis.opendocument.${tipo}`, comprimir: false }, ...Object.entries(partes).map(([nombre, datos]) => ({ nombre, datos }))])
const relacionA = (destino) => `<Relationships><Relationship Id="r1" Type="http://x/hyperlink" Target="${destino}" TargetMode="External"/></Relationships>`
const campoA = (destino) => `<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> HYPERLINK "${destino}" </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>Ver el resumen</w:t></w:r></w:p>`
const guardada = (codificacion, cuerpo) => `From: <Saved by Blink>\r\nSubject: Resumen\r\nMIME-Version: 1.0\r\nContent-Type: multipart/related; type="text/html"; boundary="----x"\r\n\r\n------x\r\nContent-Type: text/html\r\nContent-Transfer-Encoding: ${codificacion}\r\n\r\n${cuerpo}\r\n------x--\r\n`
const PAGINA_MALA = `<html><body><p>Hola</p><a href="${MALO}">Ver el resumen</a></body></html>`

describe('un enlace peligroso se ve esté donde esté', () => {
  const casos = {
    'el campo de un Word': ['a.docx', deWord(campoA(MALO))],
    'el campo simple de un Word': ['a.docx', deWord(`<w:p><w:fldSimple w:instr=" HYPERLINK &quot;${MALO}&quot; "><w:r><w:t>Ver</w:t></w:r></w:fldSimple></w:p>`)],
    'el encabezado de un Word': ['a.docx', deWord('', { 'word/header1.xml': `<w:hdr>${campoA(MALO)}</w:hdr>` })],
    'el pie de un Word': ['a.docx', deWord('', { 'word/footer1.xml': `<w:ftr><w:p><w:r><w:t>Entrá en ${MALO}</w:t></w:r></w:p></w:ftr>` })],
    'las notas de un Word': ['a.docx', deWord('', { 'word/footnotes.xml': '<w:footnotes/>', 'word/_rels/footnotes.xml.rels': relacionA(MALO) })],
    'una forma de un Word': ['a.docx', deWord(`<w:p><w:r><w:pict><v:shape href="${MALO}"/></w:pict></w:r></w:p>`)],
    'una página metida en un Word': ['a.docx', deWord('<w:altChunk r:id="r9"/>', { 'word/afchunk.html': PAGINA_MALA })],
    'la fórmula de una planilla': ['a.xlsx', deExcel({ 'xl/worksheets/sheet1.xml': `<worksheet><row><c><f>HYPERLINK("${MALO}","Ver")</f><v>Ver</v></c></row></worksheet>` })],
    'una celda escrita en la hoja': ['a.xlsx', deExcel({ 'xl/worksheets/sheet1.xml': `<worksheet><row><c t="inlineStr"><is><t>Entrá en ${MALO}</t></is></c></row></worksheet>` })],
    'los enlaces de una hoja': ['a.xlsx', deExcel({ 'xl/worksheets/_rels/sheet1.xml.rels': relacionA(MALO) })],
    'la diapositiva 90 de una presentación': ['a.pptx', deOffice({ 'ppt/presentation.xml': '<p:presentation/>', ...Object.fromEntries(Array.from({ length: 90 }, (_, i) => [`ppt/slides/slide${i + 1}.xml`, `<p:sld><a:p><a:t>Hola ${i}</a:t></a:p></p:sld>`])), 'ppt/slides/_rels/slide90.xml.rels': relacionA(MALO) })],
    'un PowerPoint viejo': ['a.ppt', armarOle([{ ruta: 'PowerPoint Document', datos: unir(new Uint8Array(64), deDosBytes(MALO), new Uint8Array(8)) }, { ruta: 'Current User', datos: new Uint8Array(40) }])],
    'un Word viejo': ['a.doc', armarOle([{ ruta: 'WordDocument', datos: unir(new Uint8Array(64), `HYPERLINK "${MALO}"`, new Uint8Array(8)) }])],
    'el pie de un documento de LibreOffice': ['a.odt', libre('text', { 'content.xml': '<office:body><text:p>Hola</text:p></office:body>', 'styles.xml': `<style:footer><text:p><text:a xlink:href="${MALO}">Ver</text:a></text:p></style:footer>` })],
    'la fórmula de una planilla de LibreOffice': ['a.ods', libre('spreadsheet', { 'content.xml': `<office:body><table:table-cell table:formula="of:=HYPERLINK(&quot;${MALO}&quot;;&quot;Ver&quot;)"><text:p>Ver</text:p></table:table-cell></office:body>` })],
    'el final de un RTF': ['a.rtf', `{\\rtf1 ${'Hola que tal. '.repeat(900)} Entrá en ${MALO} ahora}`],
    'el campo de un RTF': ['a.rtf', `{\\rtf1{\\field{\\*\\fldinst HYPERLINK "${MALO}"}{\\fldrslt Ver el resumen}}}`],
    'una página guardada con el código en quoted-printable': ['a.mht', guardada('quoted-printable', PAGINA_MALA.replaceAll('=', '=3D'))],
    'una página guardada con el código en base64': ['a.mht', guardada('base64', Buffer.from(PAGINA_MALA).toString('base64'))],
    'un marco de una página': ['a.html', `<html><p>hola</p><iframe src="${MALO}"></iframe></html>`],
    'un enlace que se completa con la base de la página': ['a.html', '<html><base href="http://galicia-validar.xyz/"><a href="login">Ver el resumen</a></html>'],
    'un enlace sin https en una página': ['a.html', '<html><a href="//galicia-validar.xyz/login">Ver</a></html>'],
    'el código de una página': ['a.html', `<html><p>hola</p><script>document.querySelector('a').href='${MALO}'</script></html>`],
    'el dibujo de un SVG': ['a.svg', `<svg xmlns="http://www.w3.org/2000/svg"><a xlink:href='${MALO}'><text>Ver</text></a></svg>`],
    'un evento con el renglón partido': ['a.ics', 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:Turno\r\nDESCRIPTION:Confirmá en http://galicia-va\r\n lidar.xyz/login\r\nEND:VEVENT\r\nEND:VCALENDAR'],
    'un contacto': ['a.vcf', `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Banco\r\nURL:${MALO}\r\nEND:VCARD`],
    'un libro electrónico': ['a.epub', armarZip([{ nombre: 'mimetype', datos: 'application/epub+zip', comprimir: false }, { nombre: 'OEBPS/uno.xhtml', datos: PAGINA_MALA }])],
    'la fórmula de una planilla de texto': ['a.csv', `Fecha;Detalle\n1/1/2026;=HYPERLINK("${MALO}";"Ver")\n`],
    'un texto de dos bytes por letra': ['a.txt', unir(Uint8Array.of(0xff, 0xfe), deDosBytes(`Hola, entrá en ${MALO} cuando puedas`))],
    'un acceso directo de Mac': ['a.webloc', `<?xml version="1.0"?><plist><dict><key>URL</key><string>${MALO}</string></dict></plist>`],
    'un documento metido adentro de otro': ['a.docx', deWord('', { 'word/embeddings/Microsoft_Word_Document.docx': deWord(campoA(MALO)) })],
    'un documento adentro de un zip': ['a.zip', comprimido({ 'resumen.docx': deWord(campoA(MALO)), 'leeme.txt': 'hola' })],
  }
  for (const [nombre, [archivo, contenido]] of Object.entries(casos)) {
    test(nombre, async () => {
      const resultado = await revisar(archivo, contenido)
      assert.equal(resultado.nivel, 'rojo', resultado.motivos.join(' | '))
      assert.ok(resultado.enlaces.some((enlace) => enlace.host === 'galicia-validar.xyz'))
    })
  }

  test('después de sesenta enlaces comunes', async () => {
    const comunes = Array.from({ length: 60 }, (_, i) => `https://sitio-comun-${i}.com.ar/nota`)
    const conTodos = [...comunes, MALO]
    const enlaces = conTodos.map((enlace) => `<a href="${enlace}">ver</a>`).join(' ')
    const formas = {
      'a.html': `<html><body>${enlaces}</body></html>`,
      'a.docx': deWord(conTodos.map(campoA).join('')),
      'a.svg': `<svg xmlns="http://www.w3.org/2000/svg">${enlaces}</svg>`,
      'a.rtf': `{\\rtf1 ${conTodos.join(' ')} }`,
      'a.txt': conTodos.join('\n'),
      'a.zip': comprimido({ 'leeme.txt': conTodos.join('\n') }),
    }
    for (const [archivo, contenido] of Object.entries(formas)) assert.equal((await revisar(archivo, contenido)).nivel, 'rojo', archivo)
  })
})

describe('lo que no se llegó a leer entero queda en gris y lo dice', () => {
  test('más enlaces de los que se pueden mirar', async () => {
    const enlaces = Array.from({ length: 3100 }, (_, i) => `https://www.argentina.gob.ar/tramite/${i}`).join('\n')
    const resultado = await revisar('enlaces.txt', enlaces)
    assert.equal(resultado.nivel, 'gris')
    assert.ok(resultado.motivos.some((motivo) => /demasiados enlaces/.test(motivo)), resultado.motivos.join(' | '))
  })

  test('un texto larguísimo', async () => {
    const resultado = await revisar('registro.txt', 'renglón de un registro común\n'.repeat(450_000))
    assert.equal(resultado.nivel, 'gris')
    assert.match(resultado.motivos.join(' '), /No pudimos leerlo entero/)
  })
})

describe('los archivos de todos los días no asustan', () => {
  const agenda = (...renglones) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', ...renglones, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const casos = {
    'una invitación de Meet': ['invite.ics', agenda('SUMMARY:Reunión de equipo', 'ORGANIZER;CN=Ana:mailto:ana@example.com', 'DESCRIPTION:Únete a la reunión:\\nhttps://meet.google.com/abc-defg-hij\\nO marca: (US) +1 402-555-0143 PIN: 123456789#\\nMás números: https://tel.meet/abc-defg-hij?pin=1234567890')],
    'una invitación de Zoom': ['invite.ics', agenda('SUMMARY:Clase', 'DESCRIPTION:Entrar a la reunión\\nhttps://us02web.zoom.us/j/81234567890?pwd=abcDEF123\\nID de reunión: 812 3456 7890\\nCódigo de acceso: 123456\\n+16465588656\\,\\,81234567890# Estados Unidos')],
    'un evento suelto': ['turno.ics', 'BEGIN:VEVENT\r\nSUMMARY:Turno\r\nDESCRIPTION:Llamar al +34 612 345 678\r\nEND:VEVENT'],
    'un contacto de afuera': ['ana.vcf', 'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ana\r\nTEL;TYPE=CELL:+34 612 345 678\r\nEND:VCARD'],
    'el resumen de una cuenta': ['extracto.csv', 'Fecha;Concepto;Importe;Saldo\n01/12/2026;TRANSFERENCIA A JUAN PEREZ;-15000,00;120000,00\n02/12/2026;PAGO TARJETA VISA;-85000,00;35000,00'],
    'una factura electrónica': ['factura.xml', '<?xml version="1.0" encoding="UTF-8"?><Factura xmlns="http://example.gob.ar/factura" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><CUIT>30-12345678-9</CUIT><Total>85000.00</Total></Factura>'],
    'un mapa': ['mapa.kml', '<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Recorrido</name></Document></kml>'],
    'un JSON': ['datos.json', '{"nombre":"Ana","telefono":"+34 612 345 678","nota":"pagar el 10"}'],
    'un trabajo de matemática': ['tp.docx', deWord('', { 'word/embeddings/oleObject1.bin': armarOle([{ ruta: '\u0001CompObj', datos: 'Microsoft Equation 3.0' }, { ruta: 'Equation Native', datos: unir(Uint8Array.of(0x1c, 0, 0, 0, 2, 0), new Uint8Array(22), Uint8Array.of(3, 1, 1, 3, 0x0a, 8, 0x81, 0), 'Times New Roman', Uint8Array.of(0, 2, 0x83, 0x78, 0, 0)) }]) })],
    'un documento con la dirección de la compu de quien lo hizo': ['apunte.docx', deWord('', { 'word/_rels/document.xml.rels': relacionA('http://localhost:8080/apunte') })],
  }
  for (const [nombre, [archivo, contenido]] of Object.entries(casos)) {
    test(nombre, async () => {
      const resultado = await revisar(archivo, contenido)
      assert.equal(resultado.nivel, 'verde', resultado.motivos.join(' | '))
    })
  }

  test('el mismo número de afuera, en un mensaje pegado en un texto, sí cuenta', async () => {
    const resultado = await revisar('chat.txt', 'Hola! Soy Marta de recursos humanos, escribime al +62 812 3456 7890 por el trabajo')
    assert.notEqual(resultado.nivel, 'verde')
  })
})
