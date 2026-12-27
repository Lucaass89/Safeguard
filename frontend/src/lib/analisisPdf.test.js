import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { armarExe, armarPdf } from '../../eval/armarArchivos.js'
import CIFRADOS from '../../eval/datos/pdf_cifrados.json' with { type: 'json' }
import { abrirPaginas, analizarPdfLeido, copiaParaPdfjs, pdfComoAdjunto } from './analisisPdf.js'

const ids = (resultado) => resultado.senales.filter((senal) => senal.puntos > 0).map((senal) => senal.id)

async function revisar(bytes, { nombre = 'factura.pdf', codigos = [], ...opciones } = {}) {
  const herramientas = { pdfjs, dibujar: codigos.length ? async () => ({ imagen: null, pixeles: {} }) : null, leerQr: async () => codigos }
  return analizarPdfLeido({ nombre, bytes, leido: await abrirPaginas(bytes, herramientas) }, opciones)
}

const deDocs = (ruta) => new Uint8Array(readFileSync(new URL(`../../../docs/${ruta}`, import.meta.url)))
const enlace = (url, rect = '60 600 300 640') => `/Annots [<< /Type /Annot /Subtype /Link /Rect [${rect}] /A << /S /URI /URI (${url}) >> >>]`

test('la copia trae los mismos bytes y no comparte memoria', () => {
  const original = new TextEncoder().encode('%PDF-1.4 /JavaScript (app.alert)')
  const copia = copiaParaPdfjs(original.buffer)
  assert.deepEqual([...copia], [...original])
  structuredClone(copia.buffer, { transfer: [copia.buffer] })
  assert.equal(copia.buffer.byteLength, 0)
  assert.ok(original.byteLength > 0)
})

describe('PDF comunes', () => {
  test('una factura sin enlaces', async () => {
    const resultado = await revisar(armarPdf({ texto: 'Factura C\nHonorarios noviembre\nTotal $ 85.000\nAlias: ana.prueba.pagos' }))
    assert.equal(resultado.nivel, 'verde')
    assert.deepEqual(resultado.motivos, ['No trae enlaces, código, archivos escondidos ni formularios.'])
    assert.equal(resultado.contenido, 'pdf')
    assert.equal(resultado.paginas.total, 1)
  })

  test('un comprobante con el enlace oficial', async () => {
    const resultado = await revisar(armarPdf({ texto: 'Comprobante de AFIP', pagina: enlace('https://www.afip.gob.ar/fe/qr/?p=abc') }))
    assert.equal(resultado.nivel, 'verde')
  })

  test('los documentos del proyecto no salen en rojo ni en amarillo', async () => {
    const resultado = await revisar(new Uint8Array(readFileSync(new URL('../../public/convenio-piloto-safeguard.pdf', import.meta.url))), { nombre: 'convenio.pdf' })
    assert.equal(resultado.nivel, 'verde', resultado.motivos.join(' '))
  })
})

describe('PDF de engaño', () => {
  test('la factura de prueba de la documentación sale en rojo', async () => {
    const resultado = await revisar(deDocs('evidencia/factura_prueba.pdf'))
    assert.equal(resultado.nivel, 'rojo')
  })

  test('el botón «Ver documento» que lleva a otro sitio', async () => {
    const resultado = await revisar(armarPdf({ texto: 'Tenes un documento compartido\nVer documento', pagina: enlace('https://docs-seguro.example.net/ver') }))
    assert.ok(ids(resultado).includes('pdf_boton_ver'))
    assert.match(resultado.motivos.join(' '), /docs-seguro\.example\.net|example\.net/)
  })

  test('una hoja que es toda un enlace', async () => {
    const resultado = await revisar(armarPdf({ texto: 'Aviso', pagina: enlace('https://aviso.example.net', '0 0 595 842') }))
    assert.ok(ids(resultado).includes('pdf_hoja_enlace'))
  })

  test('un QR que lleva a un sitio que imita a un banco', async () => {
    const resultado = await revisar(armarPdf({ texto: 'Banco Galicia\nEscanea para validar tu cuenta' }), { codigos: [{ texto: 'http://galicia-validar.xyz/login', x: 0, y: 0, w: 0.2, h: 0.2 }] })
    assert.equal(resultado.nivel, 'rojo')
    assert.ok(ids(resultado).includes('pdf_qr'))
  })

  test('un QR que desvía las llamadas del celular', async () => {
    const resultado = await revisar(armarPdf({ texto: 'Escanea para recibir tu premio' }), { codigos: [{ texto: 'tel:**21*1155550199#', x: 0, y: 0, w: 0.2, h: 0.2 }] })
    assert.equal(resultado.nivel, 'rojo')
    assert.ok(ids(resultado).includes('pdf_qr_acceso'))
  })

  test('código que se activa solo', async () => {
    const resultado = await revisar(armarPdf({ catalogo: '/OpenAction << /S /Launch /Win << /F (cmd.exe) >> >>' }))
    assert.equal(resultado.nivel, 'rojo')
  })

  test('una carta que pide la clave se lee como un mensaje', async () => {
    const resultado = await revisar(armarPdf({ texto: 'Su cuenta fue bloqueada. Responda este documento con su clave de homebanking y el codigo que recibio por SMS para desbloquearla hoy.' }))
    assert.equal(resultado.nivel, 'rojo')
    assert.ok(resultado.pide.includes('clave') || resultado.pide.includes('codigo'))
  })
})

test('lo que no se puede abrir queda en gris y dice por qué', () => {
  const cerrado = analizarPdfLeido({ nombre: 'resumen.pdf', bytes: armarPdf(), leido: { paginas: [], total: 0, texto: '', fallo: 'protegido' } })
  assert.equal(cerrado.nivel, 'gris')
  assert.match(cerrado.motivos[0], /contraseña/)
  const roto = analizarPdfLeido({ nombre: 'resumen.pdf', bytes: armarPdf(), leido: null })
  assert.equal(roto.nivel, 'gris')
})

test('si las páginas no se pudieron leer, o no todas, no da verde y lo dice', () => {
  const sinLector = analizarPdfLeido({ nombre: 'resumen.pdf', bytes: armarPdf(), leido: { paginas: [], total: 0, texto: '', fallo: 'sin_lector' } })
  assert.equal(sinLector.nivel, 'gris')
  assert.ok(sinLector.senales.some((senal) => senal.id === 'pdf_sin_lector'))
  const aMedias = analizarPdfLeido({ nombre: 'resumen.pdf', bytes: armarPdf(), leido: { paginas: [], total: 90, texto: 'Hola', fallo: null, incompleto: true } })
  assert.equal(aMedias.nivel, 'gris')
  assert.ok(aMedias.senales.some((senal) => senal.id === 'pdf_incompleto'))
})

test('uno cifrado que abre sin contraseña muestra igual el programa que esconde', () => {
  const cifrado = new Uint8Array(Buffer.from(CIFRADOS.archivos['R4 con AES'], 'base64'))
  const resultado = analizarPdfLeido({ nombre: 'factura.pdf', bytes: cifrado, leido: null })
  assert.equal(resultado.nivel, 'rojo')
  assert.ok(ids(resultado).includes('pdf_adjunto_malo'))
  assert.ok(!resultado.senales.some((senal) => senal.id === 'pdf_con_clave'))
})

test('un PDF cortado que llega en un correo no da el visto bueno', () => {
  const entero = armarPdf({ texto: 'Factura', comprimir: true })
  const adjunto = pdfComoAdjunto(analizarPdfLeido({ nombre: 'factura.pdf', bytes: entero.subarray(0, 60), leido: null }, { contexto: 'correo' }))
  assert.equal(adjunto.sinMirar, true)
})

test('un programa que se llama .pdf sale en rojo aunque no se pueda abrir', async () => {
  const resultado = await revisar(armarExe())
  assert.equal(resultado.nivel, 'rojo')
})

test('pdfComoAdjunto deja lo propio del archivo y pasa los enlaces aparte', async () => {
  const resultado = await revisar(armarPdf({ texto: 'Banco Galicia\nIngresa a tu cuenta', pagina: enlace('http://galicia-validar.xyz/login') }), { contexto: 'correo' })
  const adjunto = pdfComoAdjunto(resultado)
  const deEnlaces = new Set(resultado.enlaces.flatMap((uno) => uno.senales.map((senal) => senal.id)))
  assert.equal(adjunto.tipo.id, 'pdf')
  assert.equal(adjunto.enlaces.length, 1)
  assert.ok(adjunto.senales.every((senal) => !deEnlaces.has(senal.id)))
  assert.ok(adjunto.puntuacion <= resultado.puntuacion)
})
