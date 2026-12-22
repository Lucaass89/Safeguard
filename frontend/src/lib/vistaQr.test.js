import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { leerQr, resultadoDeQr } from './qrContenido.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { analizar } from './analisis.js'
import { conSentido, enGrupos, resumenDeQr, vistaDeQr } from './vistaQr.js'

describe('conSentido: cuándo se muestra un color', () => {
  test('una dirección web siempre lleva veredicto, sea cual sea', () => {
    for (const url of ['https://galicia-verificar.xyz/clave', 'https://www.google.com/', 'https://panaderia-ejemplo.com.ar/']) {
      const leido = leerQr(url)
      assert.equal(leido.tipo, 'web')
      assert.equal(conSentido(leido, analizar(url)), true, url)
      assert.equal(conSentido(leido, null), false)
    }
  })

  test('un texto, solo si hay algo que decir', () => {
    const comun = 'Mesa 12'
    const trampa = 'Ganaste un premio. Para cobrarlo pasame la clave del home banking y el código que te llegó'
    assert.equal(conSentido(leerQr(comun), analizarWhatsapp(comun)), false)
    assert.equal(conSentido(leerQr(trampa), analizarWhatsapp(trampa)), true)
  })

  test('lo demás, según su propio aviso', () => {
    const wifi = leerQr('WIFI:T:WPA;S:Cafe;P:clave1234;;')
    const desvio = leerQr('tel:**21*1155550199%23')
    assert.equal(conSentido(wifi, resultadoDeQr(wifi)), false)
    assert.equal(conSentido(desvio, resultadoDeQr(desvio)), true)
  })
})

describe('vistaDeQr separa lo que se dibuja de lo que se lista', () => {
  test('una red Wi-Fi', () => {
    const vista = vistaDeQr(leerQr('WIFI:T:WPA;S:Cafe de la Plaza;P:medialunas;;'))
    assert.equal(vista.red, 'Cafe de la Plaza')
    assert.equal(vista.abierta, false)
    assert.ok(!vista.resto.some(([nombre]) => nombre === 'Red'))
  })

  test('un CBU va en grupos de cuatro', () => {
    assert.equal(enGrupos('0170099220000067797370'), '0170 0992 2000 0067 7973 70')
  })

  test('un SMS muestra a quién y qué manda', () => {
    const vista = vistaDeQr(leerQr('SMSTO:+5491155550101:ALTA'))
    assert.equal(vista.texto, 'ALTA')
    assert.match(vista.numero, /5550\D?101/)
  })

  test('un contacto muestra la inicial', () => {
    const vista = vistaDeQr(leerQr('BEGIN:VCARD\nFN:Laura Gómez\nORG:Inmobiliaria Sur\nTEL:+543415550134\nEND:VCARD'))
    assert.equal(vista.inicial, 'L')
    assert.equal(vista.empresa, 'Inmobiliaria Sur')
  })

  test('un evento trae el día y el mes para la hoja del calendario', () => {
    const vista = vistaDeQr(leerQr('BEGIN:VEVENT\nSUMMARY:Feria\nDTSTART:20261228T180000\nEND:VEVENT'))
    assert.deepEqual([vista.nombre, vista.dia, vista.mes], ['Feria', '28', 'dic'])
    assert.deepEqual(vista.resto, [['Empieza', 'lunes, 28 de diciembre de 2026, 18:00']])
  })

  test('todo lo que lee el lector se puede dibujar', () => {
    const codigos = ['hola', 'geo:-32.9,-60.6', 'mailto:a@example.com?subject=Hola', 'LPA:1$smdp.example.com$ABC', 'otpauth://totp/X:a?secret=JBSWY3DP&issuer=X', '2@abc,def,ghi,1', 'market://details?id=com.ejemplo', 'javascript:alert(1)', 'bitcoin:1BoatSLRHtKNngkdXEeobR76b53LETtpyT?amount=0.1']
    for (const codigo of codigos) {
      const leido = leerQr(codigo)
      const vista = vistaDeQr(leido)
      assert.equal(vista.tipo, leido.tipo, codigo)
      assert.ok(Array.isArray(vista.resto), codigo)
    }
  })
})

describe('resumenDeQr: una línea para elegir entre varios códigos', () => {
  test('dice lo importante de cada tipo, sin el código crudo', () => {
    const casos = {
      'WIFI:T:WPA;S:Cafe de la Plaza;P:medialunas;;': 'Cafe de la Plaza',
      '0170099220000067797370': 'CBU 0170 0992 2000 0067 7973 70',
      'BEGIN:VCARD\nFN:Laura Gómez\nTEL:+543415550134\nEND:VCARD': 'Laura Gómez',
      'geo:-32.9468,-60.6393?q=Monumento a la Bandera': 'Monumento a la Bandera',
      'mailto:hola@example.com?subject=Hola': 'hola@example.com',
      'otpauth://totp/Correo:ana@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Correo': 'Correo',
    }
    for (const [codigo, resumen] of Object.entries(casos)) assert.equal(resumenDeQr(leerQr(codigo)), resumen, codigo)
  })

  test('una web y un texto se muestran como vienen, sin tapar nada', () => {
    assert.match(resumenDeQr(leerQr('https://pagos-aurora.xyz/validar')), /pagos-aurora\.xyz\/validar/)
    assert.equal(resumenDeQr(leerQr('Mesa 12')), 'Mesa 12')
    assert.ok(resumenDeQr(leerQr('a'.repeat(900))).length <= 160)
  })
})
