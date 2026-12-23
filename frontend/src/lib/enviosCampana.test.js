import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  copiasDelEnvio,
  cuentaDeEnvios,
  enlaceDePractica,
  estadoDelEnvio,
  fraseDeEnvios,
  NOTA_SIN_SENALES,
  textoBien,
  textoExplicacion,
  textoKit,
  textoSimulacion,
} from './enviosCampana.js'

const ORIGEN = 'https://safeguard-ar.vercel.app'
const NADA = { hizo_clic: false, ingreso_datos: false, completo_capacitacion: false, vio_reconocimiento: false, mail_enviado: true, pagina_abierta: false }
const evento = (extra) => ({ ...NADA, token_unico: 'tok-1', empleados: { nombre: 'Ana López' }, ...extra })

const TOCO = evento({ pagina_abierta: true, hizo_clic: true })
const CARGO = evento({ pagina_abierta: true, hizo_clic: true, ingreso_datos: true })
const TERMINO = evento({ pagina_abierta: true, hizo_clic: true, completo_capacitacion: true })
const RECONOCIO = evento({ pagina_abierta: true, vio_reconocimiento: true })
const ANTIVIRUS = evento({ pagina_abierta: true })

describe('el estado de cada persona en la campaña', () => {
  test('dice qué hizo y si le falta la explicación', () => {
    assert.equal(estadoDelEnvio(TOCO).texto, 'Tocó el enlace y le falta la explicación')
    assert.equal(estadoDelEnvio(CARGO).texto, 'Cargó datos y le falta la explicación')
    assert.equal(estadoDelEnvio(TERMINO).texto, 'Tocó el enlace y terminó la explicación')
    assert.equal(estadoDelEnvio(RECONOCIO).texto, 'Reconoció el engaño')
    assert.equal(estadoDelEnvio(NADA).texto, 'Correo enviado')
    assert.equal(estadoDelEnvio({ ...NADA, mail_enviado: false }).texto, 'Pendiente')
  })

  test('un enlace que se abrió sin señales de una persona se muestra aparte y con su nota', () => {
    const estado = estadoDelEnvio(ANTIVIRUS)
    assert.equal(estado.texto, 'El enlace se abrió sin señales de una persona')
    assert.equal(estado.nota, NOTA_SIN_SENALES)
    for (const otro of [TOCO, CARGO, TERMINO, RECONOCIO, NADA]) assert.equal(estadoDelEnvio(otro).nota, '')
  })

  test('ofrece mandar lo que corresponde', () => {
    assert.deepEqual(copiasDelEnvio(NADA), ['simulacion', 'bien'])
    assert.deepEqual(copiasDelEnvio(ANTIVIRUS), ['simulacion', 'bien'])
    assert.deepEqual(copiasDelEnvio(TOCO), ['explicacion'])
    assert.deepEqual(copiasDelEnvio(CARGO), ['explicacion'])
    assert.deepEqual(copiasDelEnvio(TERMINO), [])
    assert.deepEqual(copiasDelEnvio(RECONOCIO), ['bien'])
  })
})

describe('la cuenta de la campaña', () => {
  const cuenta = cuentaDeEnvios([TOCO, CARGO, TERMINO, RECONOCIO, ANTIVIRUS, NADA])

  test('el antivirus no suma como clic', () => {
    assert.equal(cuenta.total, 6)
    assert.equal(cuenta.clic, 3)
    assert.equal(cuenta.pctClic, 50)
    assert.equal(cuenta.datos, 1)
    assert.equal(cuenta.cap, 1)
    assert.equal(cuenta.bien, 1)
    assert.equal(cuenta.sinPersona, 1)
    assert.equal(cuenta.faltan, 2)
  })

  test('la frase lo aclara', () => {
    assert.equal(
      fraseDeEnvios(cuenta, 'email'),
      'De 6, 3 tocaron el enlace (50%). 1 cargó datos. 1 se capacitó. 1 no tocó el enlace y vio el reconocimiento. El correo salió a 6. Un enlace se abrió sin señales de una persona y no lo contamos.',
    )
    assert.match(fraseDeEnvios(cuentaDeEnvios([ANTIVIRUS, ANTIVIRUS]), 'sms'), /2 enlaces se abrieron sin señales de una persona y no los contamos\.$/)
    assert.doesNotMatch(fraseDeEnvios(cuentaDeEnvios([TOCO]), 'whatsapp'), /correo|señales/)
    assert.equal(fraseDeEnvios(cuentaDeEnvios([]), 'email'), 'Todavía no hay destinatarios en esta campaña.')
  })
})

describe('los mensajes para copiar', () => {
  const campana = {
    nombre_campana: 'Clave vencida',
    canal: 'email',
    plantillas_phishing: { remitente_falso: 'Banco Aurora', asunto_mail: 'Tu clave vence hoy', cuerpo_html: 'Renovala acá: {link}' },
    eventos_simulacion: [TOCO],
  }

  test('la simulación lleva el enlace de esa persona', () => {
    assert.equal(
      textoSimulacion(campana, TOCO, ORIGEN),
      `De: Banco Aurora\nAsunto: Tu clave vence hoy\n\nRenovala acá: ${ORIGEN}/simulacion/tok-1`,
    )
    assert.equal(
      textoSimulacion({ ...campana, canal: 'sms', plantillas_phishing: [campana.plantillas_phishing] }, TOCO, ORIGEN),
      `Renovala acá: ${ORIGEN}/simulacion/tok-1`,
    )
  })

  test('la explicación aclara que era un ejercicio y abre la misma página, que ya va directo a la explicación', () => {
    const texto = textoExplicacion(TOCO, ORIGEN)
    assert.match(texto, /^Ana, el mensaje que te llegó era un ejercicio de PhishGuard/)
    assert.match(texto, /Nadie te va a retar/)
    assert.ok(texto.endsWith(`${ORIGEN}/simulacion/tok-1`))
    assert.match(textoExplicacion({ token_unico: 'x' }, ORIGEN), /^el mensaje que te llegó/)
  })

  test('«lo hiciste bien» y el kit usan los dos enlaces', () => {
    assert.ok(textoBien(NADA, ORIGEN).includes(`${ORIGEN}/bien/`))
    assert.equal(enlaceDePractica(ORIGEN, 'tok-1', 'bien'), `${ORIGEN}/bien/tok-1`)
    const kit = textoKit(campana, ORIGEN)
    assert.ok(kit.includes('Campaña: Clave vencida') && kit.includes('Ana López'))
    assert.ok(kit.includes(`${ORIGEN}/simulacion/tok-1`) && kit.includes(`${ORIGEN}/bien/tok-1`))
  })
})
