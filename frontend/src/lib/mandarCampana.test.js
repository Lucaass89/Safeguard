import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import {
  DIAS_PARA_SALIR,
  mandarHastaTerminar,
  MAX_TANDAS,
  progresoDelEnvio,
  salidaDelRefuerzo,
  textoDelEnvio,
  textoDelRefuerzo,
} from './mandarCampana.js'
import { MAX_PERSONAS } from './precioPhishguard.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const MIGRACION = leer('../../../supabase/migrations/20261224120000_phishguard_plan_piloto_y_envios.sql')
const COLA = leer('../../../supabase/migrations/20261228180000_dominios_aprobados.sql')
const FUNCION = leer('../../../supabase/functions/phishguard-avisar-campana/index.ts')

function servidor(respuestas) {
  const pedidos = []
  return {
    pedidos,
    invocar: async (cuerpo) => {
      pedidos.push(cuerpo)
      const respuesta = respuestas[Math.min(pedidos.length, respuestas.length) - 1]
      if (respuesta instanceof Error) throw respuesta
      return respuesta
    },
  }
}

const tanda = (enviados, faltan, extra = {}) => ({
  data: { ok: enviados > 0 || faltan === 0, canal: 'email', enviados, rechazados: 0, faltan, error: '', ...extra },
  error: null,
})
const PEDIDO = { campanaId: 'c1', origen: 'https://safeguard-ar.vercel.app' }

describe('mandar una campaña hasta terminar', () => {
  test('sigue pidiendo tandas mientras falte alguien y avisa cómo va', async () => {
    const { invocar, pedidos } = servidor([tanda(40, 60), tanda(40, 20), tanda(20, 0)])
    const avances = []
    const envio = await mandarHastaTerminar(invocar, { ...PEDIDO, alAvanzar: (avance) => avances.push(avance) })
    assert.equal(pedidos.length, 3)
    assert.deepEqual(pedidos[0], { campana_id: 'c1', origen: PEDIDO.origen })
    assert.deepEqual(avances, [{ hechos: 40, faltan: 60 }, { hechos: 80, faltan: 20 }, { hechos: 100, faltan: 0 }])
    assert.equal(envio.ok, true)
    assert.equal(envio.enviados, 100)
    assert.deepEqual(textoDelEnvio(envio), { tono: 'bien', texto: 'El correo salió a 100 personas.' })
  })

  test('si una tanda no manda nada, se detiene y dice cómo seguir', async () => {
    const lleno = 'El servidor de correo llegó al máximo de mensajes por día. Los que faltan se pueden mandar mañana.'
    const { invocar, pedidos } = servidor([tanda(38, 12, { error: lleno }), tanda(0, 12, { error: lleno })])
    const envio = await mandarHastaTerminar(invocar, PEDIDO)
    assert.equal(pedidos.length, 2)
    assert.equal(envio.ok, false)
    assert.equal(
      textoDelEnvio(envio).texto,
      `El correo salió a 38 personas. Faltan 12. ${lleno} Tocá «Mandar los que faltan» para seguir: nadie lo recibe dos veces.`,
    )
  })

  test('si la organización llegó a su tope del día, lo dice', async () => {
    const [, tope] = COLA.match(/message = format\('(Tu empresa llegó al máximo[^']+)'/)
    const lleno = tope.replace('%s', '84')
    const { invocar, pedidos } = servidor([tanda(4, 23, { error: lleno }), tanda(0, 23, { error: lleno })])
    const envio = await mandarHastaTerminar(invocar, PEDIDO)
    assert.equal(pedidos.length, 2)
    assert.match(textoDelEnvio(envio).texto, /^El correo salió a 4 personas\. Faltan 23\. Tu empresa llegó al máximo de 84 correos por día\./)
    assert.ok(leer('../../../supabase/functions/_shared/envios.ts').includes("(/^SG\\d{3}$/.test(error.code ?? '') && error.message)"))
  })

  test('si a alguien le sacaron la aprobación, no dice que salió a todos', async () => {
    const { invocar } = servidor([tanda(3, 0)])
    const envio = await mandarHastaTerminar(invocar, PEDIDO)
    assert.deepEqual(textoDelEnvio({ ...envio, sinAprobar: 1 }), {
      tono: 'mal',
      texto: 'El correo salió a 3 personas. A 1 persona no se lo mandamos: su correo no está aprobado para tu empresa.',
    })
    const nadie = await mandarHastaTerminar(servidor([tanda(0, 0)]).invocar, PEDIDO)
    assert.equal(textoDelEnvio({ ...nadie, sinAprobar: 2 }).texto, 'A 2 personas no se lo mandamos: sus correos no están aprobados para tu empresa.')
    assert.deepEqual(textoDelEnvio({ ...envio, sinAprobar: 0 }), { tono: 'bien', texto: 'El correo salió a 3 personas.' })
  })

  test('una dirección rechazada no frena a las demás', async () => {
    const { invocar } = servidor([tanda(2, 1, { rechazados: 1 }), tanda(0, 0, { rechazados: 1, ok: false })])
    const envio = await mandarHastaTerminar(invocar, PEDIDO)
    assert.equal(envio.rechazados, 2)
    assert.deepEqual(textoDelEnvio(envio), {
      tono: 'mal',
      texto: 'El correo salió a 2 personas. A 2 personas no les llegó: su dirección no existe o no recibe correos.',
    })
  })

  test('si se corta la conexión queda lo que ya salió', async () => {
    for (const corte of [new Error('red'), { data: null, error: new Error('504') }]) {
      const { invocar, pedidos } = servidor([tanda(40, 10), corte])
      const envio = await mandarHastaTerminar(invocar, PEDIDO)
      assert.equal(pedidos.length, 2)
      assert.equal(envio.ok, false)
      assert.match(textoDelEnvio(envio).texto, /^El correo salió a 40 personas\. Faltan 10\. El envío se cortó/)
    }
    const { invocar } = servidor([new Error('red')])
    const envio = await mandarHastaTerminar(invocar, PEDIDO)
    assert.match(textoDelEnvio(envio, 'email').texto, /^El correo no terminó de salir\. El envío se cortó/)
  })

  test('volver a probar las direcciones rechazadas se pide una sola vez', async () => {
    const { invocar, pedidos } = servidor([tanda(40, 5), tanda(5, 0)])
    await mandarHastaTerminar(invocar, { ...PEDIDO, reintentar: true })
    assert.deepEqual(pedidos.map((pedido) => pedido.reintentar), [true, undefined])
  })

  test('por WhatsApp o SMS es un solo correo con los mensajes', async () => {
    const { invocar, pedidos } = servidor([{ data: { ok: true, canal: 'whatsapp', destino: 'ana@ejemplo.com' }, error: null }])
    const envio = await mandarHastaTerminar(invocar, PEDIDO)
    assert.equal(pedidos.length, 1)
    assert.deepEqual(textoDelEnvio(envio), {
      tono: 'bien',
      texto: 'Te mandamos los mensajes de cada persona a ana@ejemplo.com. También los copiás desde acá.',
    })
    assert.match(textoDelEnvio({ ok: false, canal: '', error: 'Falta configurar el correo.' }, 'sms').texto, /Copialos desde acá\.$/)
  })

  test('con el plan terminado muestra el motivo y no pide seguir', async () => {
    const { invocar, pedidos } = servidor([{ data: { ok: false, motivo: 'plan', error: 'Tu plan terminó.' }, error: null }])
    const envio = await mandarHastaTerminar(invocar, PEDIDO)
    assert.equal(pedidos.length, 1)
    assert.deepEqual(textoDelEnvio(envio, 'email'), { tono: 'mal', texto: 'Tu plan terminó.' })
  })

  test('si otra pestaña los está mandando, dice que espere', () => {
    const [, ocupados] = FUNCION.match(/const OCUPADOS = '([^']+)'/)
    const { tono, texto } = textoDelEnvio({ ok: false, canal: 'email', enviados: 0, rechazados: 0, faltan: 3, error: ocupados }, 'email')
    assert.equal(tono, 'mal')
    assert.equal(
      texto,
      `Faltan 3. ${ocupados} Tocá «Mandar los que faltan» para seguir: nadie lo recibe dos veces.`,
    )
    assert.match(COLA, /envio_tomado_en < now\(\) - interval '5 minutes'/)
    assert.match(ocupados, /esperá 5 minutos/)
  })

  test('el botón que nombra el mensaje está en Campañas', () => {
    const [, boton] = textoDelEnvio({ canal: 'email', enviados: 1, faltan: 1 }).texto.match(/«([^»]+)»/)
    assert.ok(leer('../pages/PanelCampanas.jsx').includes(`'${boton}'`))
  })

  test('alcanza para el plan más grande', () => {
    const maximo = Number(FUNCION.match(/const MAXIMO = (\d+)/)[1])
    assert.ok(MAX_TANDAS * maximo >= MAX_PERSONAS)
  })
})

describe('cómo va el envío', () => {
  test('empieza diciendo a cuántas y después cuenta', () => {
    assert.equal(progresoDelEnvio(null, 50).texto, 'Mandando el correo a 50 personas…')
    assert.deepEqual(progresoDelEnvio({ hechos: 40 }, 50), {
      hechos: 40,
      total: 50,
      porcentaje: 80,
      texto: 'Mandando el correo: 40 de 50…',
    })
    assert.equal(progresoDelEnvio({ hechos: 9 }, 5).porcentaje, 100)
    assert.equal(progresoDelEnvio({ hechos: 0 }, 0).porcentaje, 0)
  })
})

describe('cuándo sale el refuerzo', () => {
  test('usa el mismo horario que la tarea diaria', () => {
    const [, horario] = MIGRACION.match(/'phishguard-diario',\s*'([^']+)'/)
    assert.equal(horario, '7 13-15 * * 1-5')
    assert.match(MIGRACION, new RegExp(`now\\(\\) - interval '${DIAS_PARA_SALIR} days'`))
  })

  test('sale ese día si llega antes de la última pasada, y si no el siguiente día hábil', () => {
    assert.equal(salidaDelRefuerzo('2027-01-14T13:00:00Z').toISOString(), '2027-01-14T15:07:00.000Z')
    assert.equal(salidaDelRefuerzo('2027-01-14T18:00:00Z').toISOString(), '2027-01-15T15:07:00.000Z')
    assert.equal(salidaDelRefuerzo('2027-01-15T18:00:00Z').toISOString(), '2027-01-18T15:07:00.000Z')
    assert.equal(salidaDelRefuerzo('2027-01-16T12:00:00Z').toISOString(), '2027-01-18T15:07:00.000Z')
    assert.equal(salidaDelRefuerzo('cualquier cosa'), null)
  })

  test('la lista dice qué día sale, y con otro canal qué día llegan los mensajes', () => {
    const refuerzo = { es_refuerzo: true, estado: 'programada', canal: 'email', fecha_inicio: '2027-01-14T13:00:00Z' }
    const ahora = Date.parse('2027-01-04T12:00:00Z')
    assert.equal(textoDelRefuerzo(refuerzo, { ahora }), 'sale solo el jueves 14 de enero')
    assert.equal(textoDelRefuerzo({ ...refuerzo, canal: 'sms' }, { ahora }), 'te mandamos los mensajes el jueves 14 de enero')
    assert.equal(textoDelRefuerzo(refuerzo, { ahora: Date.parse('2027-01-14T12:00:00Z') }), 'sale solo hoy')
    assert.equal(textoDelRefuerzo(refuerzo, { ahora: Date.parse('2027-01-14T16:00:00Z') }), 'sale solo el viernes 15 de enero')
    assert.equal(textoDelRefuerzo(refuerzo, { ahora: Date.parse('2027-02-14T16:00:00Z') }), 'se pasó la fecha: no sale solo')
  })

  test('en pausa no promete una fecha, y una campaña común no dice nada', () => {
    const refuerzo = { es_refuerzo: true, estado: 'programada', canal: 'email', fecha_inicio: '2027-01-14T13:00:00Z' }
    assert.equal(textoDelRefuerzo(refuerzo, { enPausa: true }), 'en pausa: no sale hasta que pagues')
    assert.equal(textoDelRefuerzo({ ...refuerzo, es_refuerzo: false }), '')
    assert.equal(textoDelRefuerzo({ ...refuerzo, estado: 'en_proceso' }), '')
    assert.equal(textoDelRefuerzo({ ...refuerzo, fecha_inicio: null }), '')
  })
})
