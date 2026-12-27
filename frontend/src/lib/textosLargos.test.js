import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizarCorreo } from './analisisCorreo.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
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

test('un correo pegado con HTML se sigue leyendo como HTML', () => {
  const con = analizarCorreo(correo('<div>Entrá a <a href="https://ejemplo-raro.top/pagar">tu cuenta</a></div>'))
  assert.ok(con.enlaces.some((enlace) => enlace.url.includes('ejemplo-raro.top')))
})
