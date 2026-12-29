import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { filtrarPersonas, filtroPedido } from './analisisEquipo.js'
import { fasePanel, fasePedida } from './fasePanel.js'
import { MAX_PENDIENTES, pendientesPhishguard } from './inicioPanel.js'
import { resumirEquipo } from './tableroEquipo.js'

const AHORA = new Date('2026-12-04T12:00:00Z').getTime()

const tablero = {
  empleados: [
    { id: 'a', departamento: 'Ventas' },
    { id: 'b', departamento: 'Ventas' },
    { id: 'c', departamento: 'Depósito' },
  ],
  campanas: [{ id: 'c1', nombre_campana: 'Banco Ceibo', canal: 'correo', creado_en: '2026-11-28T10:00:00Z' }],
  eventos: [
    { campana_id: 'c1', empleado_id: 'a', hizo_clic: true, completo_capacitacion: true },
    { campana_id: 'c1', empleado_id: 'b', hizo_clic: true, completo_capacitacion: false },
    { campana_id: 'c1', empleado_id: 'c', hizo_clic: false },
  ],
}

const ids = (lista) => lista.map((item) => item.id)

describe('fasePanel', () => {
  test('quien administra entra directo a PhishGuard', () => {
    assert.equal(fasePanel(null, true), 'phishguard')
  })

  test('quien no administra ve SafeLink aunque pida PhishGuard', () => {
    assert.equal(fasePanel(null, false), 'safelink')
    assert.equal(fasePanel('phishguard', false), 'safelink')
    assert.equal(fasePanel('elegir', false), 'safelink')
  })

  test('respeta lo que eligió quien administra', () => {
    assert.equal(fasePanel('safelink', true), 'safelink')
    assert.equal(fasePanel('elegir', true), 'elegir')
  })

  test('mientras se revisa el rol, espera salvo que haya pedido algo', () => {
    assert.equal(fasePanel(null, null), null)
    assert.equal(fasePanel('safelink', null), 'safelink')
  })

  test('la pantalla de elegir no aparece hasta saber que administra', () => {
    assert.equal(fasePanel('elegir', null), null)
  })
})

describe('fasePedida', () => {
  test('el botón Panel pide la pantalla de elegir aplicación', () => {
    assert.equal(fasePedida({ elegir: true }), 'elegir')
    assert.equal(fasePedida({ elegir: true, busqueda: '?app=safelink' }), 'elegir')
  })

  test('la dirección puede pedir una aplicación o un enlace para revisar', () => {
    assert.equal(fasePedida({ busqueda: '?app=phishguard' }), 'phishguard')
    assert.equal(fasePedida({ busqueda: '?app=safelink' }), 'safelink')
    assert.equal(fasePedida({ busqueda: '?url=https%3A%2F%2Fejemplo.com' }), 'safelink')
  })

  test('sin pedido no elige nada y se usa la entrada de siempre', () => {
    assert.equal(fasePedida(), null)
    assert.equal(fasePedida({ busqueda: '?app=otra' }), null)
  })
})

describe('pendientesPhishguard', () => {
  test('sin tablero no hay nada', () => {
    assert.deepEqual(pendientesPhishguard(null, null, AHORA), [])
  })

  test('sin equipo solo pide cargarlo', () => {
    const lista = pendientesPhishguard({ empleados: [], campanas: [], eventos: [] }, null, AHORA)
    assert.deepEqual(ids(lista), ['equipo'])
    assert.equal(lista[0].to, '/panel/empresa')
  })

  test('con equipo y sin campañas pide la primera', () => {
    const lista = pendientesPhishguard({ ...tablero, campanas: [], eventos: [] }, null, AHORA)
    assert.deepEqual(ids(lista), ['primera'])
  })

  test('cuenta a quienes tocaron el enlace y no terminaron la explicación', () => {
    const [item] = pendientesPhishguard(tablero, null, AHORA)
    assert.equal(item.id, 'explicacion')
    assert.equal(item.tono, 'urgente')
    assert.equal(item.texto, '1 persona tocó el enlace y no terminó la explicación.')
    assert.equal(item.accion, 'Ver quién es')
  })

  test('el pendiente lleva al tablero con el filtro que muestra a esas mismas personas', () => {
    const [item] = pendientesPhishguard(tablero, null, AHORA)
    assert.equal(item.to, '/panel/tablero')
    const { porPersona } = resumirEquipo(tablero.empleados, tablero.eventos, tablero.campanas, AHORA)
    assert.deepEqual(
      filtrarPersonas(porPersona, filtroPedido(item.estado)).map((persona) => persona.id),
      ['b'],
    )
  })

  test('no avisa por alguien que ya no está en el equipo, porque el filtro tampoco lo muestra', () => {
    const sinB = { ...tablero, empleados: tablero.empleados.filter((persona) => persona.id !== 'b') }
    assert.ok(!ids(pendientesPhishguard(sinB, null, AHORA)).includes('explicacion'))
  })

  test('si quien no terminó la explicación ya mejoró, deja de ser urgente', () => {
    const conOtra = {
      ...tablero,
      campanas: [...tablero.campanas, { id: 'c2', nombre_campana: 'Rutamax', canal: 'correo', creado_en: '2026-11-30T10:00:00Z' }],
      eventos: [...tablero.eventos, { campana_id: 'c2', empleado_id: 'b', hizo_clic: false }],
    }
    const [item] = pendientesPhishguard(conOtra, null, AHORA)
    assert.equal(item.id, 'explicacion')
    assert.equal(item.tono, 'normal')
  })

  test('avisa si hace un mes que no sale una simulación', () => {
    const viejo = { ...tablero, campanas: [{ ...tablero.campanas[0], creado_en: '2026-10-20T10:00:00Z' }] }
    const lista = pendientesPhishguard(viejo, null, AHORA)
    assert.ok(ids(lista).includes('otra'))
    assert.match(lista.find((item) => item.id === 'otra').texto, /^Hace 45 días/)
  })

  test('avisa cuando quedan pocos lugares o se pasó del plan', () => {
    const pocos = pendientesPhishguard(tablero, { porDefecto: false, contratados: 5, activos: 3, excede: false }, AHORA)
    assert.equal(pocos.at(-1).texto, 'Te quedan 2 lugares en el plan.')
    const lleno = pendientesPhishguard(tablero, { porDefecto: false, contratados: 3, activos: 3, excede: false }, AHORA)
    assert.equal(lleno.at(-1).texto, 'Usaste todos los lugares del plan.')
    const pasado = pendientesPhishguard(tablero, { porDefecto: false, contratados: 25, activos: 27, excede: true }, AHORA)
    assert.equal(pasado.at(-1).texto, 'Tenés 27 personas activas y el plan cubre 25.')
    const holgado = pendientesPhishguard(tablero, { porDefecto: false, contratados: 25, activos: 3, excede: false }, AHORA)
    assert.ok(!ids(holgado).includes('plan'))
  })

  test('sin cantidad guardada no habla del plan', () => {
    const lista = pendientesPhishguard(tablero, { porDefecto: true, contratados: 25, activos: 24, excede: false }, AHORA)
    assert.ok(!ids(lista).includes('plan'))
  })

  test('lo más urgente va primero', () => {
    const viejo = {
      ...tablero,
      campanas: [{ ...tablero.campanas[0], creado_en: '2026-10-01T10:00:00Z' }],
      eventos: tablero.eventos.map((evento) => ({ ...evento, completo_capacitacion: true })),
    }
    const lista = pendientesPhishguard(viejo, { porDefecto: false, contratados: 25, activos: 27, excede: true }, AHORA)
    assert.deepEqual(ids(lista), ['plan', 'otra'])
    assert.deepEqual(
      lista.map((item) => item.tono),
      ['urgente', 'normal'],
    )
  })

  test('nunca muestra más de tres', () => {
    const viejo = { ...tablero, campanas: [{ ...tablero.campanas[0], creado_en: '2026-10-01T10:00:00Z' }] }
    const lista = pendientesPhishguard(viejo, { porDefecto: false, contratados: 3, activos: 3, excede: false }, AHORA)
    assert.ok(lista.length <= MAX_PENDIENTES)
  })

  test('avisa una semana antes de que termine el plan, sin tapar lo urgente', () => {
    const conFecha = { ...tablero, organizacion: { plan_hasta: '2026-12-10T02:59:59Z', estado_suscripcion: 'prueba_gratis' } }
    const lista = pendientesPhishguard(conFecha, null, AHORA)
    assert.deepEqual(ids(lista), ['explicacion', 'vencimiento'])
    assert.equal(lista[1].texto, 'Tu piloto termina en 5 días. Si no pagás, las campañas quedan en pausa.')
    assert.equal(lista[1].to, '/adquirir')
    const lejos = { ...tablero, organizacion: { plan_hasta: '2027-02-10T02:59:59Z' } }
    assert.ok(!ids(pendientesPhishguard(lejos, null, AHORA)).includes('vencimiento'))
  })

  test('con el plan terminado lo primero es pagar, y no propone campañas que no pueden salir', () => {
    const organizacion = { plan_hasta: '2026-12-01T02:59:59Z', estado_suscripcion: 'activa' }
    const lleno = { porDefecto: false, contratados: 3, activos: 3, excede: false }
    const viejo = { ...tablero, organizacion, campanas: [{ ...tablero.campanas[0], creado_en: '2026-10-01T10:00:00Z' }] }
    assert.deepEqual(ids(pendientesPhishguard(viejo, lleno, AHORA)), ['vencimiento', 'explicacion'])
    assert.deepEqual(ids(pendientesPhishguard({ ...tablero, organizacion, campanas: [], eventos: [] }, null, AHORA)), ['vencimiento'])
    assert.deepEqual(ids(pendientesPhishguard({ organizacion, empleados: [], campanas: [], eventos: [] }, null, AHORA)), ['vencimiento'])
  })

  test('un piloto recién habilitado empieza por cargar al equipo', () => {
    const organizacion = { plan_hasta: '2026-12-08T02:59:59Z', estado_suscripcion: 'prueba_gratis' }
    const lista = pendientesPhishguard({ organizacion, empleados: [], campanas: [], eventos: [] }, null, AHORA)
    assert.deepEqual(ids(lista), ['equipo', 'vencimiento'])
  })

  test('con todo al día no hay pendientes', () => {
    const alDia = { ...tablero, eventos: tablero.eventos.map((evento) => ({ ...evento, completo_capacitacion: true })) }
    assert.deepEqual(pendientesPhishguard(alDia, null, AHORA), [])
  })
})
