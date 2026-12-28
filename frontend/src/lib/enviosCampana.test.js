import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import {
  comoSalio,
  copiasDelEnvio,
  cuentaDeEnvios,
  ENVIO_SIN_APROBAR,
  enlaceDePractica,
  estadoDelEnvio,
  fraseDeEnvios,
  leLlego,
  NOTA_RECHAZADO,
  NOTA_SIN_APROBAR,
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
const SIN_SALIR = evento({ mail_enviado: false })
const RECHAZADO = evento({ mail_enviado: false, envio_error: 'El servidor de correo rechazó esta dirección.' })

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

  test('por correo distingue a quien falta mandarle de quien tiene una dirección que no existe', () => {
    assert.deepEqual(estadoDelEnvio(SIN_SALIR, 'email'), { texto: 'El correo todavía no salió', nota: '' })
    const rechazado = estadoDelEnvio(RECHAZADO, 'email')
    assert.match(rechazado.texto, /^No le llegó/)
    assert.equal(rechazado.nota, NOTA_RECHAZADO)
    assert.equal(estadoDelEnvio(SIN_SALIR, 'whatsapp').texto, 'Pendiente')
    assert.equal(estadoDelEnvio(TOCO, 'email').texto, 'Tocó el enlace y le falta la explicación')
  })

  test('a quien le sacaron la aprobación no se le manda, y no dice que su dirección no existe', () => {
    const sinAprobar = { ...SIN_SALIR, envio_error: ENVIO_SIN_APROBAR }
    assert.equal(comoSalio(sinAprobar, 'email'), 'sin_aprobar')
    assert.equal(comoSalio({ ...sinAprobar, mail_enviado: true }, 'email'), 'llego')
    assert.deepEqual(estadoDelEnvio(sinAprobar, 'email'), {
      texto: 'No se lo mandamos: su correo no está aprobado para tu empresa',
      nota: NOTA_SIN_APROBAR,
    })
    const cuenta = cuentaDeEnvios([NADA, sinAprobar, RECHAZADO], 'email')
    assert.deepEqual([cuenta.porSalir, cuenta.sinAprobar, cuenta.rechazados], [0, 1, 1])
    assert.match(fraseDeEnvios(cuenta, 'email'), /A 1 no se lo mandamos porque su correo no está aprobado para tu empresa\.$/)
    const panel = readFileSync(new URL('../pages/PanelCampanas.jsx', import.meta.url), 'utf8')
    assert.ok(panel.includes(`'${NOTA_SIN_APROBAR.match(/«([^»]+)»/)[1]}'`))
  })

  test('a quien ya no está en el equipo no se le manda, y no queda como pendiente', () => {
    const fuera = { ...SIN_SALIR, empleados: { nombre: 'Ana', estado: 'inactivo' } }
    assert.equal(comoSalio(fuera, 'email'), 'fuera')
    assert.equal(comoSalio({ ...fuera, empleados: { estado: 'activo' } }, 'email'), 'falta')
    assert.equal(comoSalio({ ...fuera, mail_enviado: true }, 'email'), 'llego')
    assert.match(estadoDelEnvio(fuera, 'email').texto, /ya no está activa en tu equipo/)
    const cuenta = cuentaDeEnvios([NADA, fuera], 'email')
    assert.equal(cuenta.porSalir, 0)
    assert.equal(cuenta.fuera, 1)
    assert.match(fraseDeEnvios(cuenta, 'email'), /A 1 no se lo mandamos porque ya no está activa/)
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

describe('una campaña que no terminó de salir', () => {
  const copiado = evento({ mail_enviado: false, hizo_clic: true, pagina_abierta: true })
  const eventos = [TOCO, NADA, copiado, SIN_SALIR, SIN_SALIR, RECHAZADO]

  test('el porcentaje es sobre quienes recibieron el correo', () => {
    const cuenta = cuentaDeEnvios(eventos, 'email')
    assert.equal(cuenta.total, 6)
    assert.equal(cuenta.recibieron, 3)
    assert.equal(cuenta.porSalir, 2)
    assert.equal(cuenta.rechazados, 1)
    assert.equal(cuenta.pctClic, 67)
  })

  test('quien abrió el enlace que le copiaste a mano también lo recibió', () => {
    assert.equal(leLlego(copiado, 'email'), true)
    assert.equal(leLlego(evento({ mail_enviado: false, vio_reconocimiento: true }), 'email'), true)
    assert.equal(leLlego(SIN_SALIR, 'email'), false)
    assert.equal(leLlego(SIN_SALIR, 'sms'), true)
  })

  test('la frase dice cuántas faltan y a cuántas no les llegó', () => {
    const frase = fraseDeEnvios(cuentaDeEnvios(eventos, 'email'), 'email')
    assert.match(frase, /^De 3, 2 tocaron el enlace \(67%\)\./)
    assert.match(frase, /El correo salió a 2\. Falta mandarles el correo a 2\. A 1 no le llegó: su dirección no existe/)
    assert.equal(
      fraseDeEnvios(cuentaDeEnvios([SIN_SALIR], 'email'), 'email'),
      'Todavía no le llegó a nadie. Falta mandarle el correo a 1.',
    )
  })

  test('cuenta lo mismo que la base cuando arma el tablero', () => {
    const migracion = readFileSync(new URL('../../../supabase/migrations/20261224120000_phishguard_plan_piloto_y_envios.sql', import.meta.url), 'utf8')
    const regla = migracion.match(/c\.canal <> 'email'([\s\S]*?)\)/)[1]
    const campos = [...regla.matchAll(/ev\.(\w+)/g)].map(([, campo]) => campo)
    assert.deepEqual(campos, ['mail_enviado', 'hizo_clic', 'ingreso_datos', 'completo_capacitacion', 'vio_reconocimiento'])
    for (const campo of campos) assert.equal(leLlego({ [campo]: true }, 'email'), true, campo)
    assert.equal(leLlego({ pagina_abierta: true }, 'email'), false)
  })
})

describe('lo que falta es lo mismo que va a mandar el servidor', () => {
  const leer = (nombre) => readFileSync(new URL(`../../../supabase/migrations/${nombre}`, import.meta.url), 'utf8')
  const migracion = leer('20261224120000_phishguard_plan_piloto_y_envios.sql')
  const cola = leer('20261228180000_dominios_aprobados.sql').match(/function public\.phishguard_tomar_envio[\s\S]*?\n\$\$;/)[0]

  test('usa las mismas condiciones que la cola de envíos', () => {
    const regla = migracion.match(/function public\.phishguard_sin_mandar[\s\S]*?\$\$;/)[0]
    assert.match(regla, /not ev\.mail_enviado/)
    assert.match(regla, /ev\.envio_error is null/)
    assert.match(regla, /e\.estado = 'activo'/)
    const campos = [...regla.match(/and not \(([^)]*)\)/)[1].matchAll(/ev\.(\w+)/g)].map(([, campo]) => campo)
    for (const campo of campos) assert.equal(comoSalio({ [campo]: true }, 'email'), 'llego', campo)
    for (const condicion of regla.match(/(?:and|where) .+/g).slice(1)) assert.ok(cola.includes(condicion.replace(';', '')), condicion)
  })

  test('la cola frena a quien no está aprobado y lo anota con el texto que reconoce el panel', () => {
    assert.match(cola, /exit when public\.phishguard_correo_aprobado\(v_org, v_envio\.email\);/)
    assert.ok(cola.includes(`set envio_error = '${ENVIO_SIN_APROBAR}'`))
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

  test('un mensaje que se guardó sin el lugar del enlace igual lo lleva', () => {
    const sinLugar = { ...campana, canal: 'sms', plantillas_phishing: { cuerpo_html: 'Tu clave vence hoy. ' } }
    assert.equal(textoSimulacion(sinLugar, TOCO, ORIGEN), `Tu clave vence hoy.\n${ORIGEN}/simulacion/tok-1`)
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
