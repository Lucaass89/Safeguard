import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { SECCIONES_GUIA } from './guiaPhishguard.js'
import {
  areasConPorcentaje,
  DIAS_PARA_CERRAR,
  fechaDeSalida,
  fueraDelEquipo,
  historialCaidas,
  notaDeQuienesNoEstan,
  porFechaDeSalida,
  recienSalio,
  resumirEquipo,
  soloCerradas,
  toco,
  YA_NO_ESTA,
} from './tableroEquipo.js'

const AHORA = new Date('2026-12-04T12:00:00Z').getTime()

const empleados = [
  { id: 'a', nombre: 'Ana', departamento: 'Ventas' },
  { id: 'b', nombre: 'Bruno', departamento: 'Ventas' },
  { id: 'c', nombre: 'Carla', departamento: 'Depósito' },
  { id: 'd', nombre: 'Dante', departamento: '' },
]

const campanas = [
  { id: 'c1', nombre_campana: 'Primera', canal: 'email', creado_en: '2026-10-01T10:00:00Z' },
  { id: 'c2', nombre_campana: 'Segunda', canal: 'sms', creado_en: '2026-11-01T10:00:00Z', es_refuerzo: true },
]

const evento = (campana, empleado, resto = {}) => ({ id: `${campana}-${empleado}`, campana_id: campana, empleado_id: empleado, ...resto })
const cayo = { hizo_clic: true }
const cayoYTermino = { hizo_clic: true, completo_capacitacion: true }

const resumir = (eventos, lista = campanas, ahora = AHORA) => resumirEquipo(empleados, eventos, lista, ahora)
const persona = (resumen, id) => resumen.porPersona.find((item) => item.id === id)

describe('la fecha de un refuerzo es la del día en que sale', () => {
  const creada = '2026-11-10T10:00:00Z'
  const salio = '2026-12-03T13:07:00Z'
  const refuerzo = { es_refuerzo: true, estado: 'en_proceso', creado_en: creada, fecha_inicio: salio }

  test('no la del día en que se programó, tres semanas antes', () => {
    assert.equal(fechaDeSalida(refuerzo), salio)
    assert.equal(fechaDeSalida({ ...refuerzo, estado: 'programada' }), creada)
    assert.equal(fechaDeSalida({ ...refuerzo, es_refuerzo: false }), creada)
    assert.equal(fechaDeSalida({ es_refuerzo: true, estado: 'en_proceso', creado_en: creada }), creada)
    assert.equal(fechaDeSalida(null), null)
  })

  test('por eso queda primero en la lista aunque haya una campaña creada después', () => {
    const otra = { creado_en: '2026-11-20T10:00:00Z' }
    assert.deepEqual([otra, refuerzo].sort(porFechaDeSalida), [refuerzo, otra])
  })

  test('recién salido no marca como mejorada a una persona que todavía no lo abrió', () => {
    const lista = [
      { id: 'c1', creado_en: '2026-11-10T09:00:00Z' },
      { id: 'r1', es_refuerzo: true, creado_en: salio },
    ]
    const eventos = [evento('c1', 'a', cayoYTermino), evento('r1', 'a')]
    assert.equal(persona(resumir(eventos, lista), 'a').resultado, 'cayo')
    const cerrado = Date.parse(salio) + DIAS_PARA_CERRAR * 86_400_000
    assert.equal(persona(resumir(eventos, lista, cerrado), 'a').resultado, 'mejoro')
  })
})

describe('toco', () => {
  test('cuenta el clic y los datos', () => {
    assert.equal(toco({ hizo_clic: true }), true)
    assert.equal(toco({ ingreso_datos: true }), true)
    assert.equal(toco({ pagina_abierta: true }), false)
    assert.equal(toco(undefined), false)
  })
})

describe('campañas que recién salieron', () => {
  test('una campaña queda cerrada a los días que dice la pantalla', () => {
    const hace = (dias) => new Date(AHORA - dias * 86_400_000).toISOString()
    assert.equal(recienSalio(hace(0), AHORA), true)
    assert.equal(recienSalio(hace(DIAS_PARA_CERRAR - 1), AHORA), true)
    assert.equal(recienSalio(hace(DIAS_PARA_CERRAR), AHORA), false)
    assert.equal(recienSalio(undefined, AHORA), false)
    assert.deepEqual(soloCerradas([{ fecha: hace(20) }, { fecha: hace(1) }], AHORA), [{ fecha: hace(20) }])
  })
})

describe('la guía', () => {
  test('dice a los cuántos días cuenta una campaña nueva', () => {
    const { pasos } = SECCIONES_GUIA.find((seccion) => seccion.id === 'resultados')
    assert.ok(pasos.some((paso) => paso.includes(`Una campaña nueva cuenta a los ${DIAS_PARA_CERRAR} días`)))
  })
})

describe('resumirEquipo', () => {
  test('el resultado es el de la última campaña y no queda en rojo para siempre', () => {
    const resumen = resumir([
      evento('c1', 'a', cayoYTermino),
      evento('c2', 'a'),
      evento('c1', 'b'),
      evento('c2', 'b', cayo),
      evento('c1', 'c'),
    ])
    assert.equal(persona(resumen, 'a').resultado, 'mejoro')
    assert.equal(persona(resumen, 'b').resultado, 'cayo')
    assert.equal(persona(resumen, 'c').resultado, 'nocayo')
    assert.equal(persona(resumen, 'd').resultado, 'sin')
  })

  test('guarda cuántas veces cayó y de cuántas', () => {
    const ana = persona(resumir([evento('c1', 'a', cayo), evento('c2', 'a')]), 'a')
    assert.equal(ana.veces, 1)
    assert.equal(ana.recibio, 2)
  })

  test('no importa el orden en que llegan los eventos', () => {
    const eventos = [evento('c2', 'a'), evento('c1', 'a', cayo)]
    assert.equal(persona(resumir(eventos), 'a').resultado, 'mejoro')
    assert.equal(persona(resumir(eventos.toReversed()), 'a').resultado, 'mejoro')
  })

  test('mandar una campaña nueva no pone en verde a quien cayó', () => {
    const nueva = [...campanas, { id: 'c3', nombre_campana: 'Nueva', creado_en: '2026-12-04T09:00:00Z' }]
    const eventos = [evento('c2', 'a', cayo), evento('c3', 'a')]
    assert.equal(persona(resumir(eventos, nueva), 'a').resultado, 'cayo')
    assert.equal(persona(resumir(eventos, nueva, AHORA + DIAS_PARA_CERRAR * 86_400_000), 'a').resultado, 'mejoro')
  })

  test('si en la nueva ya cayó o reconoció el engaño, cuenta enseguida', () => {
    const nueva = [...campanas, { id: 'c3', nombre_campana: 'Nueva', creado_en: '2026-12-04T09:00:00Z' }]
    const resumen = resumir(
      [evento('c2', 'a'), evento('c3', 'a', cayo), evento('c2', 'b', cayo), evento('c3', 'b', { vio_reconocimiento: true })],
      nueva,
    )
    assert.equal(persona(resumen, 'a').resultado, 'cayo')
    assert.equal(persona(resumen, 'b').resultado, 'mejoro')
  })

  test('le falta la explicación si no terminó la de la última vez que cayó', () => {
    const resumen = resumir([
      evento('c1', 'a', cayoYTermino),
      evento('c2', 'a', cayo),
      evento('c1', 'b', cayo),
      evento('c2', 'b', cayoYTermino),
      evento('c1', 'c', cayo),
      evento('c2', 'c'),
    ])
    assert.equal(persona(resumen, 'a').falta, true)
    assert.equal(persona(resumen, 'b').falta, false)
    assert.equal(persona(resumen, 'c').falta, true)
  })

  test('las áreas suman el último resultado de cada persona', () => {
    const { porArea } = resumir([
      evento('c1', 'a', cayo),
      evento('c2', 'a'),
      evento('c2', 'b', cayo),
      evento('c2', 'c'),
    ])
    assert.deepEqual(
      porArea.toSorted((a, b) => a.area.localeCompare(b.area, 'es')),
      [
        { area: 'Depósito', total: 1, cayo: 0, noCayo: 1 },
        { area: 'General', total: 1, cayo: 0, noCayo: 0 },
        { area: 'Ventas', total: 2, cayo: 1, noCayo: 1 },
      ],
    )
  })
})

describe('areasConPorcentaje', () => {
  test('ordena de la peor a la mejor y marca la peor', () => {
    const areas = areasConPorcentaje([
      { area: 'Docentes', total: 2, cayo: 0, noCayo: 1 },
      { area: 'Administración', total: 2, cayo: 2, noCayo: 0 },
    ])
    assert.deepEqual(
      areas.map((area) => [area.area, area.porcentaje, area.reforzar]),
      [
        ['Administración', 100, true],
        ['Docentes', 0, false],
      ],
    )
  })

  test('si nadie cayó la última vez no marca ninguna', () => {
    assert.ok(areasConPorcentaje([{ area: 'Ventas', total: 2, cayo: 0, noCayo: 2 }]).every((area) => !area.reforzar))
  })

  test('saca las áreas que todavía no recibieron nada', () => {
    assert.equal(areasConPorcentaje([{ area: 'Nueva', total: 3, cayo: 0, noCayo: 0 }]).length, 0)
  })
})

describe('personas que ya no están', () => {
  const eventos = [evento('c1', 'a', cayo), evento('c1', 'z', cayo), evento('c2', 'z', cayo), evento('c2', 'y')]

  test('cuenta cuántas hay en las campañas y lo explica', () => {
    assert.equal(fueraDelEquipo(empleados, eventos), 2)
    assert.equal(fueraDelEquipo(empleados, eventos.slice(0, 1)), 0)
    assert.equal(notaDeQuienesNoEstan(0), '')
    assert.match(notaDeQuienesNoEstan(1), /1 persona que ya no está/)
    assert.match(notaDeQuienesNoEstan(2), /2 personas que ya no están/)
  })

  test('en el historial figuran sin nombre ni área inventada', () => {
    const [caida] = historialCaidas(empleados, [evento('c1', 'z', { ...cayo, fecha_evento: '2026-10-02T10:00:00Z' })], campanas)
    assert.equal(caida.nombre, YA_NO_ESTA)
    assert.equal(caida.area, '—')
  })
})

describe('historialCaidas', () => {
  test('trae solo las caídas, de la más nueva a la más vieja', () => {
    const lista = historialCaidas(
      empleados,
      [
        evento('c1', 'a', { ...cayo, fecha_evento: '2026-10-02T10:00:00Z' }),
        evento('c2', 'b', { ingreso_datos: true, fecha_evento: '2026-11-02T10:00:00Z' }),
        evento('c1', 'c', { fecha_evento: '2026-10-02T10:00:00Z' }),
      ],
      campanas,
    )
    assert.deepEqual(
      lista.map((caida) => [caida.nombre, caida.campana, caida.accion, caida.refuerzo]),
      [
        ['Bruno', 'Segunda', 'Cargó datos', true],
        ['Ana', 'Primera', 'Tocó el enlace', false],
      ],
    )
  })

  test('terminar la explicación días después no corre la fecha del clic', () => {
    const carpeta = new URL('../../../supabase/migrations/', import.meta.url)
    const ultima = readdirSync(carpeta)
      .sort()
      .map((archivo) => readFileSync(new URL(archivo, carpeta), 'utf8'))
      .filter((sql) => /create or replace function public\.phishguard_registrar\(/.test(sql))
      .pop()
    assert.match(ultima, /fecha_evento = case when hizo_clic or ingreso_datos then fecha_evento else now\(\) end/)
  })
})
