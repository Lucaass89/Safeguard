import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { armarCorreo, armarExe, armarPdf } from '../../eval/armarArchivos.js'
import { abrirPaginas } from './analisisPdf.js'
import { enlaceParaAbrir, prepararArchivo, prepararCorreo, prepararEnlace, prepararMensaje } from './lecturaLocal.js'

const abrirPdf = (bytes) => abrirPaginas(bytes, { pdfjs })
const leerImagen = async () => []
const herramientas = { abrirPdf, leerImagen }
const enlace = (url) => `/Annots [<< /Type /Annot /Subtype /Link /Rect [60 600 300 640] /A << /S /URI /URI (${url}) >> >>]`
const conEnlace = armarPdf({ texto: 'Banco Galicia\nIngresa a tu cuenta', pagina: enlace('http://galicia-validar.xyz/login') })

describe('qué se revisa y qué se le pregunta al servidor', () => {
  test('un enlace', () => {
    const plan = prepararEnlace('https://sitio-raro.example.net/a')
    assert.equal(plan.url, 'https://sitio-raro.example.net/a')
    assert.deepEqual(plan.dominios, ['example.net'])
    assert.equal(prepararEnlace(''), null)
  })

  test('un mensaje pregunta por su peor enlace', () => {
    const plan = prepararMensaje('Mirá https://www.argentina.gob.ar y http://galicia-validar.xyz/login')
    assert.equal(plan.url, 'http://galicia-validar.xyz/login')
    assert.equal(prepararMensaje('Hola, ¿cómo estás?').url, null)
    assert.deepEqual(prepararMensaje('Hola, ¿cómo estás?').dominios, [])
    assert.equal(prepararMensaje('  '), null)
  })

  test('un correo pregunta también por el dominio de quien escribe', async () => {
    const plan = await prepararCorreo('De: Avisos <avisos@sitio-raro.com>\nAsunto: Hola\n\nMirá https://otro-sitio.com/a', herramientas)
    assert.equal(plan.remitente, 'sitio-raro.com')
    assert.equal(plan.url, 'https://otro-sitio.com/a')
    assert.equal(await prepararCorreo(' ', herramientas), null)
  })

  test('releer cambia el resultado con lo que contestó el servidor', async () => {
    const plan = await prepararCorreo('De: Avisos <avisos@sitio-raro.com>\nAsunto: Hola\n\nHola, ¿cómo va?', herramientas)
    const releido = plan.releer(null, { dominio: 'sitio-raro.com', edad_dias: 2 })
    assert.ok(releido.senales.some((senal) => senal.id === 'cor_dominio_nuevo'))
  })
})

describe('prepararArchivo manda cada archivo a su lector', () => {
  test('un PDF', async () => {
    const plan = await prepararArchivo(new File([conEnlace], 'resumen.pdf'), herramientas)
    assert.equal(plan.local.contenido, 'pdf')
    assert.equal(plan.url, 'http://galicia-validar.xyz/login')
  })

  test('un .eml, con el PDF que trae adentro abierto de verdad', async () => {
    const fuente = armarCorreo({ de: 'Ana <ana@example.com>', asunto: 'Resumen', html: '<p>Te paso el resumen</p>', adjuntos: [{ nombre: 'resumen.pdf', tipo: 'application/pdf', datos: conEnlace }] })
    const plan = await prepararArchivo(new File([fuente], 'correo.eml'), herramientas)
    assert.equal(plan.local.contenido, 'correo')
    assert.ok(plan.local.enlaces.some((uno) => uno.host === 'galicia-validar.xyz'))
    assert.equal(plan.local.nivel, 'rojo')
  })

  test('un .eml con varios PDF: se abren de a tres y cada uno queda en su lugar', async () => {
    let abiertos = 0
    let masJuntos = 0
    const abrir = async (bytes, opciones) => {
      abiertos += 1
      masJuntos = Math.max(masJuntos, abiertos)
      assert.ok(opciones.reloj.promesa)
      await new Promise((listo) => setTimeout(listo, 5))
      abiertos -= 1
      return abrirPdf(bytes)
    }
    const comun = armarPdf({ texto: 'Factura' })
    const adjuntos = Array.from({ length: 7 }, (_, i) => ({ nombre: `hoja${i}.pdf`, tipo: 'application/pdf', datos: i === 4 ? conEnlace : comun }))
    const fuente = armarCorreo({ de: 'Ana <ana@example.com>', asunto: 'Hojas', html: '<p>Te paso las hojas</p>', adjuntos: [{ nombre: 'leeme.txt', tipo: 'text/plain', datos: 'hola' }, ...adjuntos] })
    const { local } = await prepararArchivo(new File([fuente], 'correo.eml'), { abrirPdf: abrir, leerImagen })
    assert.equal(masJuntos, 3)
    assert.deepEqual(local.correo.adjuntos.map((adjunto) => adjunto.nivel), ['verde', 'verde', 'verde', 'verde', 'verde', 'rojo', 'verde', 'verde'])
  })

  test('un .eml que empieza con los controles del servidor se lee como correo', async () => {
    const fuente = armarCorreo({
      de: '"Banco Galicia" <avisos@clientes-seguros.xyz>',
      asunto: 'Su cuenta fue suspendida',
      cabeceras: ['Authentication-Results: mx.example.com; spf=fail; dmarc=fail', 'DKIM-Signature: v=1; a=rsa-sha256; b=abc'],
      html: '<p>Confirme su clave de homebanking en las próximas 24 horas.</p>',
    })
    const { local } = await prepararArchivo(new File([fuente], 'correo.eml'), herramientas)
    assert.equal(local.contenido, 'correo')
    assert.equal(local.nivel, 'rojo')
    assert.ok(local.pide.includes('clave'))
  })

  test('cualquier otro archivo', async () => {
    const plan = await prepararArchivo(new File([armarExe()], 'factura.pdf'), herramientas)
    assert.equal(plan.local.contenido, 'archivo')
    assert.equal(plan.local.nivel, 'rojo')
    assert.equal(plan.url, null)
  })

  test('una imagen que no se puede abrir', async () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, ...new Uint8Array(400)])
    const plan = await prepararArchivo(new File([png], 'promo.png'), { abrirPdf, leerImagen: async () => Promise.reject(new Error('rota')) })
    assert.equal(plan.local.nivel, 'gris')
    assert.equal(plan.url, null)
  })

  test('una imagen con un QR', async () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, ...new Uint8Array(400)])
    const plan = await prepararArchivo(new File([png], 'promo.png'), { abrirPdf, leerImagen: async () => [{ texto: 'http://galicia-validar.xyz/login' }] })
    assert.equal(plan.url, 'http://galicia-validar.xyz/login')
  })
})

test('enlaceParaAbrir saltea lo que no se puede abrir', () => {
  assert.equal(enlaceParaAbrir([{ sinSitio: true }, { demasiadoLarga: true }, { url: 'x' }]).url, 'x')
  assert.equal(enlaceParaAbrir([]), null)
  assert.equal(enlaceParaAbrir(undefined), null)
})
