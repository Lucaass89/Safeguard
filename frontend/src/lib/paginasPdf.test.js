import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { armarPdf } from '../../eval/armarArchivos.js'
import { enlacesDeAnotaciones, leerPaginas, textoConLugares } from './paginasPdf.js'

const conEnlace = armarPdf({
  texto: 'Factura pendiente\nVer documento',
  pagina: '/Annots [<< /Type /Annot /Subtype /Link /Rect [59.5 84.2 297.5 168.4] /A << /S /URI /URI (https://example.com/ver) >> >>]',
})
const cerca = (uno, otro) => Math.abs(uno - otro) < 0.01

describe('leerPaginas', () => {
  test('saca el texto con su lugar en la hoja y los enlaces', async () => {
    const leido = await leerPaginas(conEnlace, { pdfjs })
    assert.equal(leido.fallo, null)
    assert.equal(leido.total, 1)
    assert.match(leido.texto, /Factura pendiente\s+Ver documento/)
    const [pagina] = leido.paginas
    const [enlace] = pagina.enlaces
    assert.equal(enlace.url, 'https://example.com/ver')
    assert.ok(cerca(enlace.x, 0.1) && cerca(enlace.y, 0.8) && cerca(enlace.w, 0.4) && cerca(enlace.h, 0.1), JSON.stringify(enlace))
    const pieza = pagina.piezas.find((una) => leido.texto.slice(una.desde, una.hasta).startsWith('Factura'))
    assert.ok(cerca(pieza.x, 60 / 595))
    assert.ok(pieza.y > 0.07 && pieza.y < 0.1, String(pieza.y))
    assert.ok(pieza.w > 0.1 && pieza.w < 0.3)
  })

  test('dibuja la hoja y busca códigos QR en el dibujo', async () => {
    const leido = await leerPaginas(conEnlace, {
      pdfjs,
      dibujar: async () => ({ imagen: 'data:image/jpeg;base64,xx', pixeles: { width: 1, height: 1 } }),
      leerQr: async () => [{ texto: 'https://qr.example.com', x: 0, y: 0, w: 0.1, h: 0.1 }],
    })
    assert.equal(leido.paginas[0].imagen, 'data:image/jpeg;base64,xx')
    assert.equal(leido.paginas[0].codigos[0].texto, 'https://qr.example.com')
  })

  test('si no se puede dibujar, igual entrega el texto', async () => {
    const leido = await leerPaginas(conEnlace, { pdfjs, dibujar: async () => { throw new Error('sin lienzo') } })
    assert.match(leido.texto, /Factura pendiente/)
    assert.equal(leido.paginas[0].fallo, true)
  })

  test('un archivo roto se anota como ilegible', async () => {
    const leido = await leerPaginas(new TextEncoder().encode('esto no es un PDF'), { pdfjs })
    assert.deepEqual(leido, { paginas: [], total: 0, texto: '', fallo: 'ilegible' })
  })

  test('uno con contraseña se anota como protegido', async () => {
    const error = Object.assign(new Error('clave'), { name: 'PasswordException' })
    const leido = await leerPaginas(new Uint8Array(3), { pdfjs: { getDocument: () => ({ promise: Promise.reject(error) }) } })
    assert.equal(leido.fallo, 'protegido')
  })
})

test('textoConLugares numera cada pieza desde donde empieza la hoja', () => {
  const vista = { width: 100, height: 200, scale: 1, transform: [1, 0, 0, -1, 0, 200] }
  const { texto, piezas } = textoConLugares({ items: [{ str: 'Hola', transform: [10, 0, 0, 10, 20, 180], width: 30, hasEOL: true }, { type: 'beginMarkedContent' }, { str: ' ', transform: [1, 0, 0, 1, 0, 0] }] }, vista, 50)
  assert.equal(texto, 'Hola\n ')
  assert.equal(piezas.length, 1)
  assert.equal(piezas[0].desde, 50)
  assert.equal(piezas[0].hasta, 54)
  assert.deepEqual([piezas[0].texto, piezas[0].pareja], ['Hola', false])
  assert.ok(cerca(piezas[0].x, 0.2) && cerca(piezas[0].w, 0.3))
})

test('enlacesDeAnotaciones saltea lo que no tiene dirección', () => {
  const vista = { width: 100, height: 100, convertToViewportPoint: (x, y) => [x, 100 - y] }
  assert.deepEqual(enlacesDeAnotaciones([{ rect: [0, 0, 1, 1] }, { url: ' https://example.com ', rect: [0, 50, 50, 100] }], vista), [{ url: 'https://example.com', x: 0, y: 0, w: 0.5, h: 0.5 }])
  assert.deepEqual(enlacesDeAnotaciones(null, vista), [])
})
