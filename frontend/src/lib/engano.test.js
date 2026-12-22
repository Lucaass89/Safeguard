import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { leerEngano, marcaQueDiceSer, NOMBRE_PEDIDO, NOTA_CODIGO, pedidosDe, tipoDeEnlaces } from './engano.js'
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
    ['cuenta', 'Busco una cuenta para cobrar unas ventas, te quedás con el 8 por ciento'],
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

  test('cada pedido tiene su ícono en el resultado', () => {
    const fuente = readFileSync(new URL('../components/Resultado.jsx', import.meta.url), 'utf8')
    const iconos = fuente.match(/const ICONO_PEDIDO = \{([^}]+)\}/)[1]
    for (const id of Object.keys(NOMBRE_PEDIDO)) assert.match(iconos, new RegExp(`\\b${id}: [A-Z]\\w+,`), id)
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

describe('tu cuenta, tu CBU y tu alias', () => {
  test('pedirte el CBU para depositarte no es una trampa', () => {
    for (const texto of [
      'Pasame tu CBU así te deposito los honorarios',
      'Necesito tu alias para transferirte lo de ayer',
      'Hola, soy de sueldos. Necesitamos tu CBU para acreditarte las vacaciones',
    ]) {
      assert.equal(nivel(texto), 'verde', ids(texto).join(', '))
      assert.deepEqual(leerEngano(texto).pide.filter((id) => ['plata', 'cuenta'].includes(id)), [], texto)
    }
  })

  test('prestar tu cuenta da rojo si te ofrecen plata y amarillo si no', () => {
    const conPremio = 'Necesito tu cuenta para recibir una transferencia, te doy el 10%'
    const sinPremio = '¿Me prestás tu Mercado Pago para que me depositen un trabajo?'
    assert.equal(nivel(conPremio), 'rojo')
    assert.equal(nivel(sinPremio), 'amarillo')
    for (const texto of [conPremio, sinPremio]) assert.deepEqual(leerEngano(texto).pide, ['cuenta'], texto)
  })

  test('el alias donde te hacen mandar plata no es el tuyo', () => {
    const texto = 'Ma, cambié de número. Transferime $85.000 al alias pago.urgente.mp'
    assert.equal(nivel(texto), 'rojo')
    for (const id of ['msj_pide_cuenta', 'msj_apuro']) assert.ok(!ids(texto).includes(id), id)
  })

  test('las palabras de un alias o de un usuario no cuentan', () => {
    for (const texto of ['Mi alias es premio.urgente.gratis', 'El alias nuevo es clave.token.mp, agendalo', 'Escribile a soporte.urgente.banco por la reunión']) {
      assert.deepEqual(ids(texto), [], texto)
    }
    assert.ok(ids('Es urgente.Transferime 20 mil').includes('msj_apuro'))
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

describe('casos que se escapaban', () => {
  const EN_ROJO = [
    'Le va a llegar un código por mensaje, entréguenos el código para darle el turno',
    'Para que no perdamos la cuenta reenviame los 6 numeritos que te mandamos recién',
    'Tengo grabaciones tuyas. Si no recibo 900 dólares en bitcoin se las mando a todos tus contactos',
  ]
  for (const texto of EN_ROJO) test(texto, () => assert.equal(nivel(texto), 'rojo'))

  const CON_SENAL = [
    ['msj_escribir_a_otro', 'Mamá, se me ha roto el móvil, escribeme a este WhatsApp que es de un compañero'],
    ['msj_escribir_a_otro', 'Mandame un mensaje a este número, mi celular se rompió'],
    ['msj_cambio_de_cuenta', 'Nuestra cuenta anterior está siendo auditada. Realicen el pago de la factura al siguiente CBU nuevo'],
    ['msj_no_se_puede_ver', 'Si me señás hoy con el 40% te la reservo, no llego a mostrarla porque vivo lejos'],
    ['msj_colecta', 'Lo tienen que operar y no llegamos. Cualquier ayuda sirve, alias todos.por.benja'],
    ['msj_llamar_a_este_numero', 'Se autorizó un cargo por $8,450.00. Si no lo reconoces marca de inmediato al 55 4170 9921'],
    ['msj_responde_y_llaman', 'Compra por $98.000 en una casa de electrodomésticos. Si no la hizo responda NO y lo llamamos'],
    ['msj_falso_soporte', 'Su equipo está infectado. Comuníquese con el soporte de Windows al 0800-222-4455'],
    ['msj_reenviar_paquetes', 'Buscamos gente que reciba encomiendas en su domicilio y las reenvíe. Pagamos por semana'],
    ['msj_cambio_de_billetes', 'Señora, mañana pasamos por su casa a canjear los billetes viejos por los nuevos'],
    ['msj_pasale_a_otro', 'Te transfiero todo junto y le girás la diferencia al transportista cuando retire'],
    ['msj_paga_antes', 'Te lo despacho por correo apenas me acredite la transferencia'],
    ['msj_te_busca_charla', 'Vi tu perfil y me encantó, agregame a este otro número así charlamos'],
    ['msj_trabajo_que_cobra', 'Revisamos tu CV y quedaste seleccionado. Transferí $9.000 para el curso de ingreso'],
    ['msj_conocido_pide_plata', 'Abuela soy Nico, ¿me transferís 30 mil? Mañana te los doy'],
  ]
  for (const [id, texto] of CON_SENAL) {
    test(`${id}: ${texto}`, () => {
      assert.ok(ids(texto).includes(id), ids(texto).join(', '))
      assert.ok(['amarillo', 'rojo'].includes(nivel(texto)))
    })
  }
})

describe('casos que se marcaban de más', () => {
  const COMUNES = [
    'Pa, ¿me prestás el auto el sábado? Te lo devuelvo con el tanque lleno',
    '¿Me podés prestar la escalera? Es para colgar un cuadro',
    'Prestame atención un segundo, ¿a qué hora salís?',
    'Compra aprobada por $ 18.450. Si no la reconocés llamá al 0800-555-0199',
    'Se me rompió el celu, te contesto mañana desde la compu',
    'No puedo mostrarla hoy, ¿te sirve mañana a la tarde?',
    'Mañana me entregan el pedido, después te cuento el código de descuento que usé',
    'Estamos juntando ropa y juguetes para el comedor, si pueden colaborar traigan el sábado',
    'La notebook tiene un virus, mañana la llevo al técnico',
    'Vi tus fotos de Bariloche, escribime cuando vuelvas',
    'No le cuentes a nadie todavía, estamos esperando un bebé',
    'Cuando te acrediten el reintegro me lo pasás, que lo pagué yo',
    'Llego a Ezeiza el martes con dos valijas, ¿me venís a buscar?',
    'El dólar llegó a 1.500, qué locura',
    'El seguro tiene que cubrir los gastos del choque',
  ]
  for (const texto of COMUNES) test(texto, () => assert.equal(nivel(texto), 'verde', ids(texto).join(', ')))

  test('prestar plata sigue siendo un pedido', () => {
    for (const texto of ['¿Me prestás 50 lucas hasta el viernes?', '¿Me prestás la plata del alquiler?', 'Prestame unos pesos y te los doy el lunes', '¿Me podés prestar guita?']) {
      assert.ok(leerEngano(texto).pide.includes('plata'), texto)
    }
  })

  test('el aviso de cambio de contraseña con «si no fuiste vos, ignoralo» no asusta', () => {
    const aviso = 'Recibimos un pedido para cambiar la contraseña de tu cuenta. El enlace vence en 24 horas. Si no fuiste vos, no hagas nada.'
    assert.deepEqual(ids(aviso).filter((id) => ['msj_amenaza', 'msj_apuro'].includes(id)), [])
    assert.ok(ids(`Tu cuenta fue suspendida. ${aviso}`).includes('msj_amenaza'))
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
