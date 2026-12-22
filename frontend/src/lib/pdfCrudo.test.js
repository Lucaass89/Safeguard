import assert from 'node:assert/strict'
import { deflateSync } from 'node:zlib'
import { describe, test } from 'node:test'
import { armarPdf, unir } from '../../eval/armarArchivos.js'
import { abrirPdf, esDiccionario, textoDePdf } from './pdfCrudo.js'

const comoTexto = (bytes) => new TextDecoder().decode(bytes)

describe('abrirPdf', () => {
  test('encuentra el catálogo y sigue las referencias', () => {
    const pdf = abrirPdf(armarPdf({ catalogo: '/OpenAction 6 0 R', objetos: ['<< /S /URI /URI (https://example.com/a\\(b\\)) >>'] }))
    assert.equal(pdf.campo(pdf.catalogo, 'Type'), '/Catalog')
    const accion = pdf.campo(pdf.catalogo, 'OpenAction')
    assert.ok(esDiccionario(accion))
    assert.equal(textoDePdf(pdf.campo(accion, 'URI')), 'https://example.com/a(b)')
  })

  test('descomprime las hojas', () => {
    const pdf = abrirPdf(armarPdf({ texto: 'Hola mundo', comprimir: true }))
    const hoja = [...pdf.objetos.values()].find((objeto) => esDiccionario(objeto.valor) && objeto.valor.has('Length'))
    assert.match(comoTexto(pdf.datosDe(hoja)), /\(Hola mundo\) Tj/)
  })

  test('lee los objetos guardados adentro de otro objeto', () => {
    const adentro = '20 0 << /S /Launch /Win << /F (cmd.exe) >> >>'
    const guardado = new Uint8Array(deflateSync(adentro))
    const pdf = abrirPdf(armarPdf({ objetos: [unir(`<< /Type /ObjStm /N 1 /First 5 /Length ${guardado.length} /Filter /FlateDecode >>\nstream\n`, guardado, '\nendstream')] }))
    assert.equal(pdf.campo(pdf.objetos.get(20).valor, 'S'), '/Launch')
  })

  test('anota las órdenes escritas con disfraz', () => {
    const pdf = abrirPdf(armarPdf({ catalogo: '/Open#41ction << /S /J#61vaScript /JS (x) >>' }))
    assert.deepEqual([...pdf.disfrazados].sort(), ['JavaScript', 'OpenAction'])
  })

  test('un PDF roto o que no es un PDF no hace fallar', () => {
    const entero = armarPdf({ comprimir: true })
    for (const parte of [0, 0.1, 0.4, 0.7, 0.9]) assert.doesNotThrow(() => abrirPdf(entero.subarray(0, Math.floor(entero.length * parte))))
    assert.doesNotThrow(() => abrirPdf(new TextEncoder().encode(`%PDF-1.7\n1 0 obj ${'['.repeat(5000)}`)))
  })
})

test('textoDePdf entiende las formas de escribir un texto', () => {
  assert.equal(textoDePdf('\u00fe\u00ff\u0000a\u0000\u00f1\u0000o'), 'año')
  assert.equal(textoDePdf('\u00ef\u00bb\u00bfa\u00c3\u00b1o'), 'año')
  assert.equal(textoDePdf(null), '')
})
