import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarExe, armarZip, unir } from '../../eval/armarArchivos.js'
import { analizarCorreo } from './analisisCorreo.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { inspeccionarArchivo } from './inspeccionArchivo.js'
import { leerOrdenes } from './ordenes.js'
import { claseDeJs } from './pdfEstructura.js'
import { extensionDe, trucosDelNombre } from './tipoArchivo.js'

const LARGO = 100_000
const TOPE_MS = 3000
const muchas = (pedazo) => pedazo.repeat(Math.ceil(LARGO / pedazo.length))
const correo = (cuerpo, cabeceras = []) => ['From: Ana Prueba <ana@example.com>', 'Subject: Hola', ...cabeceras, '', cuerpo].join('\n')

function rapido(revisar, texto) {
  const inicio = performance.now()
  const resultado = revisar(texto)
  assert.ok(resultado)
  const tardo = performance.now() - inicio
  assert.ok(tardo < TOPE_MS, `Tardó ${Math.round(tardo)} ms`)
}

describe('un texto larguísimo no cuelga la revisión', () => {
  const MENSAJES = {
    'una tira de números': `Tu número es ${muchas('0')}`,
    'una tira de letras': muchas('a1b2'),
    'la misma letra': muchas('a'),
    'un enlace con muchos signos al final': `https://ejemplo.com/${muchas('.')}x`,
    'una dirección de correo con muchos guiones al final': `ana@example.com${muchas('-')}x`,
  }
  for (const [nombre, texto] of Object.entries(MENSAJES)) test(`mensaje con ${nombre}`, () => rapido(analizarWhatsapp, texto))

  const CORREOS = {
    'el remitente': `From: ${muchas('a1b2')}\nSubject: Hola\n\nHola`,
    'el asunto': `From: Ana Prueba <ana@example.com>\nSubject: ${muchas('a1b2')}\n\nHola`,
    'el texto': correo(muchas('a1b2')),
    'los espacios al final de un renglón': correo(`Hola${muchas(' ')}x`, ['Content-Transfer-Encoding: quoted-printable']),
    'un estilo sin cerrar': correo(`<style>${muchas('<style>')}</div>`, ['Content-Type: text/html']),
    'etiquetas sin cerrar': correo(muchas('<a ')),
    'un asunto codificado': `From: Ana Prueba <ana@example.com>\nSubject: =?utf-8?B?${muchas('SG9s')}${muchas('YQ==').slice(0, 4)}?=\n\nHola`,
  }
  for (const [nombre, texto] of Object.entries(CORREOS)) test(`correo con mucho en ${nombre}`, () => rapido(analizarCorreo, texto))

  test('nombre de archivo con muchos espacios', () => {
    rapido(trucosDelNombre, `factura.pdf${muchas(' ')}x .exe`)
    rapido(() => extensionDe(`factura.pdf${muchas('.')}x.exe`), '')
    assert.equal(trucosDelNombre(`factura.pdf${' '.repeat(60)}.exe`).espacios, true)
    assert.equal(extensionDe('factura.exe...'), 'exe')
  })
})

describe('un archivo armado para trabar la revisión no la traba', () => {
  const enBytes = (texto) => new TextEncoder().encode(texto)
  const LETRAS = 400_000
  const tira = (pedazo) => pedazo.repeat(Math.ceil(LETRAS / pedazo.length))
  const documento = (partes) => armarZip([{ nombre: '[Content_Types].xml', datos: '<Types/>' }, ...partes])
  const word = (xml, otras = []) => documento([{ nombre: 'word/document.xml', datos: xml }, ...otras])
  const libre = (xml, otras = []) => armarZip([{ nombre: 'mimetype', datos: 'application/vnd.oasis.opendocument.text', comprimir: false }, { nombre: 'content.xml', datos: xml }, ...otras])
  const pdf = (cuerpo) => enBytes(`%PDF-1.4\n${cuerpo}\n%%EOF`)
  const listas = (cuantas) => pdf(`1 0 obj<</Type/Catalog/Names<</JavaScript 2 0 R>>>>endobj\n2 0 obj<</Kids[${'2 0 R '.repeat(cuantas)}]>>endobj`)
  const ARCHIVOS = {
    'acceso.url': enBytes(`[InternetShortcut]${tira('\n')}`),
    'pagina.html': enBytes(`<html><input type=password name=clave>${tira('<title ')}`),
    'codigo.html': enBytes(`<html><script>clipboard.writetext;${tira('ctrl+v ')}</script>`),
    'dibujo.svg': enBytes(`<svg>${tira('xlink:href="http:')}`),
    'planilla.csv': enBytes(tira(',=cmd')),
    'parrafos.docx': word(tira('<w:p>')),
    'letras.docx': word(`<w:p>${tira('a')}</w:p>`),
    'direcciones.docx': word(`<w:p>${tira('http://')}</w:p>`),
    'relaciones.docx': word('<w:p>a</w:p>', [{ nombre: 'word/_rels/document.xml.rels', datos: tira('<Relationship ') }]),
    'textos.xlsx': documento([{ nombre: 'xl/workbook.xml', datos: '<workbook/>' }, { nombre: 'xl/sharedStrings.xml', datos: tira('<si></si>') }]),
    'parrafos.odt': libre(tira('<text:p>')),
    'objetos.odt': libre(`<draw:object ${tira(' xlink:href="')}`),
    'llaves.rtf': enBytes(`{\\rtf1${tira('{\\*')}`),
    'objetos.rtf': enBytes(`{\\rtf1${tira('\\objdata ')}`),
    'listas.pdf': listas(10),
    'abierto.pdf': pdf(tira('1 0 obj<</A[')),
    'flujos.pdf': pdf(tira('1 0 obj<</Type/ObjStm/N 1/First 4/Filter/FlateDecode>>stream\nxx\n')),
    'finales.pdf': pdf(`/Encrypt ${tira('trailer<<')}`),
    'codigo.pdf': pdf(`1 0 obj<</S/JavaScript/JS(${tira('/*')})>>endobj`),
    'programa.exe': unir(armarExe(), tira('\\local state')),
  }
  for (const [nombre, bytes] of Object.entries(ARCHIVOS)) test(nombre, () => rapido(() => inspeccionarArchivo({ nombre, bytes }), ''))

  const CODIGOS = {
    'letras armadas con números': tira('chr(1'),
    'espacios después de una orden': `-join${tira(' ')}`,
    'nombres larguísimos': `_0x${tira('a')}`,
  }
  for (const [nombre, texto] of Object.entries(CODIGOS)) test(`código con ${nombre}`, () => rapido((entrada) => [leerOrdenes(entrada)], texto))
  for (const texto of [tira('/*'), tira('AFNumber('), tira('%u0000x')]) test(`código de PDF: ${texto.slice(0, 8)}…`, () => rapido(claseDeJs, texto))
})

test('un correo pegado con HTML se sigue leyendo como HTML', () => {
  const con = analizarCorreo(correo('<div>Entrá a <a href="https://ejemplo-raro.top/pagar">tu cuenta</a></div>'))
  assert.ok(con.enlaces.some((enlace) => enlace.url.includes('ejemplo-raro.top')))
})
