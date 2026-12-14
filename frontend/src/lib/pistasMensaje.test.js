import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  esMensajeDeChat,
  marcarPistas,
  NOTAS_PISTAS,
  pistasDelMensaje,
  SENALES_RECONOCIDAS,
  separarRemitente,
  textoDeLeccion,
} from './pistasMensaje.js'

const CEO =
  'Hola, soy el director. Estoy en una reunión y no puedo hablar. Necesito que hagas una transferencia ahora, el proveedor no espera. Entrá acá y confirmá: {link}'

describe('las pistas de un mensaje de práctica', () => {
  test('marca el apuro, el pedido de plata y el enlace', () => {
    const marcadas = marcarPistas(CEO).filter((tramo) => tramo.pista)
    assert.deepEqual(marcadas, [
      { texto: 'transferencia', pista: 'plata' },
      { texto: 'ahora', pista: 'apuro' },
      { texto: 'no espera', pista: 'apuro' },
      { texto: 'enlace', pista: 'enlace' },
    ])
  })

  test('no se come el resto del texto', () => {
    const texto = 'Tu clave de home banking vence hoy a las 18.\nRenovala acá: {link}'
    const tramos = marcarPistas(texto)
    assert.equal(tramos.map((tramo) => (tramo.pista === 'enlace' ? '{link}' : tramo.texto)).join(''), texto)
  })

  test('reconoce montos, plazos y palabras con tilde sin cortar palabras', () => {
    const marcadas = (texto) => marcarPistas(texto).filter((tramo) => tramo.pista).map((tramo) => tramo.texto)
    assert.deepEqual(marcadas('Registramos una compra por $186.400. Si no respondés en 2 horas, el cargo queda firme.'), [
      '$186.400',
      'en 2 horas',
      'queda firme',
    ])
    assert.deepEqual(marcadas('Confirmá tus datos y tu CBU antes del viernes.'), ['tus datos', 'CBU', 'antes del viernes'])
    assert.deepEqual(marcadas('Ahorá en la tasación de tu clavel'), [])
    assert.deepEqual(marcadas('La cuota figura impaga: pagala hoy o la cuenta queda inhabilitada.'), [
      'pagala',
      'hoy',
      'inhabilitada',
    ])
  })

  test('junta las palabras seguidas de la misma pista', () => {
    const marcadas = marcarPistas('Tu clave vence hoy a las 18.').filter((tramo) => tramo.pista)
    assert.deepEqual(marcadas, [
      { texto: 'clave', pista: 'plata' },
      { texto: 'vence hoy', pista: 'apuro' },
    ])
  })

  test('no marca la hora de la notificación que encabeza el mensaje', () => {
    const marcadas = marcarPistas('Vitrina Envíos  ·  hoy\nNo pudimos dejar tu pedido. Reprogramá ahora: {link}')
      .filter((tramo) => tramo.pista)
      .map((tramo) => tramo.texto)
    assert.deepEqual(marcadas, ['ahora', 'enlace'])
  })

  test('numera las pistas en el orden en que aparecen, empezando por quién lo manda', () => {
    const resultado = pistasDelMensaje({ remitente: 'Director', asunto: 'Necesito un favor urgente', cuerpo: CEO })
    assert.deepEqual(resultado.remitente, { texto: 'Director', nombre: 'Director', direccion: '', numero: 1 })
    assert.deepEqual(
      resultado.pistas.map((pista) => [pista.numero, pista.id]),
      [
        [1, 'remitente'],
        [2, 'apuro'],
        [3, 'plata'],
        [4, 'enlace'],
      ],
    )
    assert.equal(resultado.pistas[1].texto, NOTAS_PISTAS.apuro)
    const numerados = resultado.cuerpo.filter((tramo) => tramo.numero).map((tramo) => [tramo.texto, tramo.numero])
    assert.deepEqual(numerados, [
      ['transferencia', 3],
      ['enlace', 4],
    ])
    assert.equal(resultado.cuerpo.find((tramo) => tramo.texto === 'ahora').numero, undefined)
  })

  test('separa el nombre de la dirección del remitente', () => {
    assert.deepEqual(separarRemitente('Banco Ceibo <alertas@ceibo-aviso.com>'), {
      nombre: 'Banco Ceibo',
      direccion: 'alertas@ceibo-aviso.com',
    })
    assert.deepEqual(separarRemitente('"Mesa de ayuda" <soporte@ayuda-it.net>').nombre, 'Mesa de ayuda')
    assert.deepEqual(separarRemitente('Correo Nacional'), { nombre: 'Correo Nacional', direccion: '' })
    assert.deepEqual(separarRemitente(), { nombre: '', direccion: '' })
  })

  test('el enlace siempre aparece, aunque el texto no lo traiga', () => {
    const resultado = pistasDelMensaje({ cuerpo: 'Hola, ¿cómo estás?' })
    assert.equal(resultado.remitente, null)
    assert.deepEqual(resultado.pistas.map((pista) => pista.id), ['enlace'])
    assert.deepEqual(resultado.cuerpo, [
      { texto: 'Hola, ¿cómo estás?\n' },
      { texto: 'enlace', pista: 'enlace', numero: 1 },
    ])
    assert.deepEqual(pistasDelMensaje().asunto, [])
    assert.equal(pistasDelMensaje({ cuerpo: 'Entrá: {link}' }).cuerpo.filter((tramo) => tramo.pista).length, 1)
  })

  test('cada pista tiene su nota y su frase para quien no cayó', () => {
    assert.deepEqual(Object.keys(NOTAS_PISTAS), ['remitente', 'apuro', 'plata', 'enlace'])
    assert.deepEqual(Object.keys(SENALES_RECONOCIDAS), Object.keys(NOTAS_PISTAS))
  })

  test('la lección de cada caso tiene título y texto aunque falten', () => {
    assert.deepEqual(textoDeLeccion({ titulo: 'El banco no pide la clave', cuerpo: 'Entrá desde la app.' }), {
      titulo: 'El banco no pide la clave',
      cuerpo: 'Entrá desde la app.',
    })
    const vacia = textoDeLeccion()
    assert.equal(vacia.titulo, 'Un pedido real no llega así')
    assert.match(vacia.cuerpo, /apuraba/)
    assert.equal(textoDeLeccion({ cuerpo: 'Era una simulación del área de sistemas.' }).cuerpo, vacia.cuerpo)
  })

  test('en WhatsApp y SMS no hay asunto, así que no numera sus pistas', () => {
    assert.equal(esMensajeDeChat('whatsapp'), true)
    assert.equal(esMensajeDeChat('sms'), true)
    assert.equal(esMensajeDeChat('email'), false)
    assert.equal(esMensajeDeChat(undefined), false)
    const resultado = pistasDelMensaje({
      canal: 'whatsapp',
      remitente: 'Director',
      asunto: 'Necesito un favor urgente',
      cuerpo: CEO,
    })
    assert.deepEqual(resultado.asunto, [])
    const numerados = resultado.cuerpo.filter((tramo) => tramo.numero).map((tramo) => [tramo.texto, tramo.numero])
    assert.deepEqual(numerados, [
      ['transferencia', 2],
      ['ahora', 3],
      ['enlace', 4],
    ])
  })
})
