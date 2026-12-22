import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { leerEngano, marcaQueDiceSer, NOTA_CODIGO, pedidosDe, tipoDeEnlaces } from './engano.js'
import { REGLAS } from './reglasEngano.js'

const ids = (texto, opciones) => leerEngano(texto, opciones).senales.filter((senal) => senal.puntos > 0).map((senal) => senal.id)
const nivel = (texto) => analizarWhatsapp(texto).nivel

describe('reglas', () => {
  test('cada regla tiene su texto, su peso y no se repite', () => {
    assert.equal(new Set(REGLAS.map((regla) => regla.id)).size, REGLAS.length)
    for (const regla of REGLAS) {
      assert.ok(regla.peso > 0, regla.id)
      assert.ok(regla.texto.endsWith('.') && regla.texto.length > 25, regla.id)
      assert.ok(regla.patrones.length > 0 && regla.patrones.every((expresion) => expresion.flags.includes('g')), regla.id)
    }
  })

  test('el motivo que se muestra no repite lo que escribió la otra persona', () => {
    const { motivos } = leerEngano('Soy tu primo Ernestino. Pasame el código 482913 que te llegó')
    assert.ok(motivos.length > 0)
    assert.doesNotMatch(motivos.join(' '), /Ernestino|482913/)
  })
})

describe('qué te piden', () => {
  const PEDIDOS = [
    ['codigo', 'Te va a llegar un código de 6 dígitos, ¿me lo pasás?'],
    ['clave', 'Necesito tu usuario y clave del home banking para destrabar la cuenta'],
    ['tarjeta', 'Mandame una foto de tu tarjeta de los dos lados con el código de seguridad'],
    ['control', 'Instalá AnyDesk así te ayudo a cancelar la compra'],
    ['plata', '¿Me podés transferir 50 mil? Te los devuelvo mañana'],
    ['datos', 'Para el trámite pasame foto del DNI y tu fecha de nacimiento'],
  ]
  for (const [pedido, texto] of PEDIDOS) {
    test(`${pedido}: ${texto}`, () => {
      assert.ok(leerEngano(texto).pide.includes(pedido))
    })
  }

  test('también cuando lo ordena sin «me»: mandá, enviá, pasá', () => {
    for (const texto of [
      'Para cobrarlo mandá la clave de tu home banking al 11 5555 0199',
      'Para recibir el bono enviá el código que te llegó por SMS',
      'Mandá el número de tu tarjeta y el código de atrás para acreditar la devolución',
      'Envíe el código recibido para completar su registro',
      'Hola, para validar tu cuenta de WhatsApp reenviá los 6 dígitos que te llegaron',
    ]) {
      assert.equal(nivel(texto), 'rojo', texto)
    }
  })

  test('pedidosDe los ordena y les pone nombre', () => {
    assert.deepEqual(
      pedidosDe({ pide: ['plata', 'codigo'] }).map((pedido) => pedido.texto),
      ['Te pide un código', 'Te pide plata'],
    )
    assert.deepEqual(pedidosDe(null), [])
  })
})

describe('lo que no es un pedido', () => {
  const COMUNES = [
    'Nunca te vamos a pedir tu clave ni un código por mensaje',
    'No le pases el código a nadie, ni aunque diga que es del banco',
    'Tu código de verificación es 482913. No lo compartas.',
    '¿Me pasás el código postal de tu casa?',
    'Pasame la clave del wifi cuando puedas',
    'El banco manda la clave token por SMS cuando entrás desde otro celular',
    'WhatsApp manda un código de 6 dígitos cuando cambiás de celular, no lo compartas',
    'Te envié el código de verificación de la escuela a tu mail, si no llega avisame',
    'Ya mandé la foto del DNI por la app del banco, me aprobaron la cuenta',
    'Pasá la tarjeta SUBE por el molinete y esperame arriba',
    'Mandame foto de la tarjeta de cumpleaños que hiciste',
    'Ma, llegué bien, te llamo a la noche',
    'Che, ¿vas al asado del sábado? Llevá hielo',
    'Recordatorio: turno con el Dr. Pérez mañana a las 10:30',
    'Te transferí los 5 mil de la pizza, avisame si te llegaron',
  ]
  for (const texto of COMUNES) {
    test(texto, () => assert.equal(nivel(texto), 'verde'))
  }

  test('un código para vos trae la nota de no pasarlo', () => {
    const resultado = leerEngano('Tu código de verificación es 482913. No lo compartas con nadie.')
    assert.equal(resultado.codigoPropio, true)
    assert.deepEqual(resultado.pide, [])
    assert.ok(resultado.motivos.includes(NOTA_CODIGO))
  })
})

describe('combinaciones', () => {
  test('número nuevo y pedido de plata es el cuento del familiar', () => {
    const resultado = leerEngano('Hola ma, este es mi número nuevo. ¿Me transferís 80 mil? Después te explico')
    assert.ok(resultado.senales.some((senal) => senal.id === 'msj_cuento_del_familiar'))
    assert.equal(resultado.motivos.filter((motivo) => /número/.test(motivo)).length, 1)
  })

  test('el motivo de la combinación reemplaza a los de sus partes también en lo marcado', () => {
    const resultado = leerEngano('Hola ma, este es mi número nuevo. ¿Me transferís 80 mil?')
    for (const evidencia of resultado.evidencias) assert.ok(resultado.motivos.includes(evidencia.texto), evidencia.id)
  })

  test('una sola pista suelta no alcanza', () => {
    assert.equal(nivel('Contestame urgente cuando puedas'), 'verde')
    assert.equal(nivel('Hoy me robaron el celular en el tren, estoy bien'), 'verde')
  })

  test('la presión se calma si todos los enlaces son oficiales', () => {
    const texto = 'Tu cuenta será bloqueada. Verificá tu identidad hoy'
    assert.ok(ids(texto, { enlace: 'ajeno' }).includes('msj_amenaza'))
    assert.deepEqual(ids(texto, { enlace: 'oficial' }), [])
  })

  test('presentarse como una marca con un enlace de otro lado da rojo', () => {
    assert.equal(nivel('Mercado Pago: tu cuenta fue suspendida. Reactivala en https://soporte-cuentas.top/ingresar'), 'rojo')
  })
})

describe('lo que queda marcado', () => {
  test('cada marca cae en el pedazo del mensaje que la causó', () => {
    const texto = '👋 Hola, soy Ana del Banco Nación. Pasame el *código* que te llegó por SMS'
    const { evidencias } = leerEngano(texto)
    const marcado = evidencias.map((evidencia) => texto.slice(evidencia.desde, evidencia.hasta))
    assert.ok(marcado.some((pedazo) => /código/.test(pedazo)))
    for (const evidencia of evidencias) assert.ok(evidencia.desde < evidencia.hasta && evidencia.hasta <= texto.length)
  })

  test('un texto larguísimo no traba la revisión', () => {
    const inicio = performance.now()
    leerEngano('necesito que me pases la clave del banco urgente '.repeat(2000))
    assert.ok(performance.now() - inicio < 1500)
  })
})

test('tipoDeEnlaces pide que todos sean oficiales', () => {
  const oficial = (enlace) => enlace === 'a'
  assert.equal(tipoDeEnlaces([], oficial), 'ninguno')
  assert.equal(tipoDeEnlaces(['a', 'a'], oficial), 'oficial')
  assert.equal(tipoDeEnlaces(['a', 'b'], oficial), 'ajeno')
})

test('marcaQueDiceSer reconoce a quien se presenta, no a quien se nombra de paso', () => {
  for (const texto of ['mercado pago: tu cuenta fue limitada', 'te escribimos de mercado pago por tu cuenta', 'tu cuenta de mercado pago', 'revisa tu saldo. equipo de mercado pago']) {
    assert.equal(marcaQueDiceSer(texto)?.marca, 'mercadopago', texto)
  }
  for (const texto of ['te mando la foto por whatsapp', 'mira esto. lo vi en instagram', 'te paso el link. compralo por mercado libre']) {
    assert.equal(marcaQueDiceSer(texto), null, texto)
  }
})
