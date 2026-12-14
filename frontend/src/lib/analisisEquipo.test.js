import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  areasConPorcentaje,
  cifrasEquipo,
  despuesPersona,
  evolucionCampanas,
  filtrarPersonas,
  iniciales,
  mapaDeCalor,
  nivelDeCalor,
  NIVELES_CALOR,
  recomendaciones,
  resultadoPersona,
} from './analisisEquipo.js'

const porPersona = [
  { id: 'a', nombre: 'Ana Gómez', departamento: 'Administración', participo: true, cayo: true, capacitado: true, mejoro: true },
  { id: 'b', nombre: 'Bruno Paz', departamento: 'Administración', participo: true, cayo: true, capacitado: false },
  { id: 'c', nombre: 'Carla Ruiz', departamento: 'Docentes', participo: true, cayo: false, reconocio: true },
  { id: 'd', nombre: 'Dante', departamento: 'Docentes', participo: false, cayo: false },
]

const porArea = [
  { area: 'Docentes', total: 2, cayo: 0, noCayo: 1, cap: 0, mejoro: 0 },
  { area: 'Administración', total: 2, cayo: 2, noCayo: 0, cap: 1, mejoro: 1 },
]

describe('cifrasEquipo', () => {
  test('cuenta solo a quienes recibieron una simulación', () => {
    assert.deepEqual(cifrasEquipo(porPersona), {
      personas: 4,
      evaluadas: 3,
      cayeron: 2,
      pctCayeron: 67,
      capacitados: 1,
      pctCapacitados: 50,
      mejoraron: 1,
    })
  })
})

describe('areasConPorcentaje', () => {
  test('ordena de la peor a la mejor y marca la peor', () => {
    const areas = areasConPorcentaje(porArea)
    assert.equal(areas[0].area, 'Administración')
    assert.equal(areas[0].porcentaje, 100)
    assert.equal(areas[0].reforzar, true)
    assert.equal(areas[1].reforzar, false)
  })

  test('saca las áreas que todavía no recibieron nada', () => {
    assert.equal(areasConPorcentaje([{ area: 'Nueva', total: 3, cayo: 0, noCayo: 0 }]).length, 0)
  })
})

describe('evolucionCampanas', () => {
  test('va de la más vieja a la más nueva', () => {
    const campanas = [
      { id: 'c2', nombre_campana: 'Segunda', creado_en: '2026-11-01T00:00:00Z' },
      { id: 'c1', nombre_campana: 'Primera', creado_en: '2026-10-01T00:00:00Z' },
    ]
    const eventos = [
      { campana_id: 'c1', hizo_clic: true },
      { campana_id: 'c1', hizo_clic: false },
      { campana_id: 'c2', hizo_clic: false },
      { campana_id: 'c2', hizo_clic: false },
    ]
    assert.deepEqual(evolucionCampanas(campanas, eventos).map((c) => [c.nombre, c.porcentaje]), [
      ['Primera', 50],
      ['Segunda', 0],
    ])
  })
})

describe('recomendaciones', () => {
  test('propone refuerzo, explicación pendiente y cómo viene', () => {
    const lista = recomendaciones({
      areas: areasConPorcentaje(porArea),
      porPersona,
      evolucion: [{ porcentaje: 50 }, { porcentaje: 25 }],
    })
    assert.deepEqual(lista.map((item) => item.id), ['refuerzo', 'capacitacion', 'evolucion'])
    assert.equal(lista[0].titulo, 'Mandá un refuerzo a Administración.')
    assert.match(lista[1].titulo, /^1 persona cayó/)
    assert.match(lista[2].texto, /de 50 % a 25 %/)
  })

  test('si nadie cayó en la última, sugiere algo más difícil', () => {
    const lista = recomendaciones({ areas: [], porPersona: [], evolucion: [{ porcentaje: 0 }] })
    assert.deepEqual(lista.map((item) => item.id), ['dificil'])
  })

  test('cada una trae su botón y su color', () => {
    const lista = recomendaciones({
      areas: areasConPorcentaje(porArea),
      porPersona,
      evolucion: [{ porcentaje: 25 }, { porcentaje: 50 }],
    })
    assert.deepEqual(
      lista.map((item) => [item.id, item.tono, item.accion.destino, item.accion.texto]),
      [
        ['refuerzo', 'amarillo', 'campanas', 'Armar el refuerzo'],
        ['capacitacion', 'rojo', 'falta', 'Ver quién es'],
        ['evolucion', 'amarillo', 'campanas', 'Armar otra campaña'],
      ],
    )
    assert.equal(lista[0].accion.area, 'Administración')
  })
})

describe('mapaDeCalor', () => {
  const empleados = [
    { id: 'a', departamento: 'Ventas' },
    { id: 'b', departamento: 'Ventas' },
    { id: 'c', departamento: 'Depósito' },
    { id: 'd', departamento: '' },
  ]
  const campanas = [
    { id: 'c1', nombre_campana: 'Primera', creado_en: '2026-09-01T00:00:00Z' },
    { id: 'c2', nombre_campana: 'Segunda', creado_en: '2026-10-01T00:00:00Z', es_refuerzo: true },
  ]
  const eventos = [
    { campana_id: 'c1', empleado_id: 'a', hizo_clic: true },
    { campana_id: 'c1', empleado_id: 'b', hizo_clic: false },
    { campana_id: 'c1', empleado_id: 'c', hizo_clic: false },
    { campana_id: 'c1', empleado_id: 'd', ingreso_datos: true },
    { campana_id: 'c2', empleado_id: 'a', hizo_clic: false },
  ]
  const areas = [
    { area: 'Ventas', cayo: 1, evaluadas: 2, porcentaje: 50, reforzar: false },
    { area: 'General', cayo: 1, evaluadas: 1, porcentaje: 100, reforzar: true },
    { area: 'Depósito', cayo: 0, evaluadas: 1, porcentaje: 0, reforzar: false },
  ]

  test('una columna por campaña, de la más vieja a la más nueva', () => {
    const mapa = mapaDeCalor({ areas, empleados, eventos, campanas })
    assert.deepEqual(
      mapa.columnas.map((columna) => [columna.nombre, columna.esRefuerzo]),
      [
        ['Primera', false],
        ['Segunda', true],
      ],
    )
  })

  test('cada celda cuenta a quienes tocaron el enlace o cargaron datos en esa campaña', () => {
    const mapa = mapaDeCalor({ areas, empleados, eventos, campanas })
    assert.deepEqual(
      mapa.filas.map((fila) => [fila.area, fila.reforzar, fila.celdas.map((celda) => celda && celda.porcentaje), fila.total.porcentaje]),
      [
        ['Ventas', false, [50, 0], 50],
        ['General', true, [100, null], 100],
        ['Depósito', false, [0, null], 0],
      ],
    )
    assert.deepEqual(mapa.filas[0].celdas[0], { porcentaje: 50, cayeron: 1, recibieron: 2, nivel: 3 })
  })

  test('muestra como mucho las últimas campañas', () => {
    const mapa = mapaDeCalor({ areas, empleados, eventos, campanas }, 1)
    assert.deepEqual(mapa.columnas.map((columna) => columna.id), ['c2'])
  })

  test('el color va por escalones', () => {
    assert.deepEqual([0, 1, 24, 25, 49, 50, 100].map(nivelDeCalor), [0, 1, 1, 2, 2, 3, 3])
    assert.deepEqual(NIVELES_CALOR.map((item) => item.nivel), [0, 1, 2, 3])
  })
})

describe('filtrarPersonas', () => {
  test('filtra por resultado', () => {
    assert.deepEqual(filtrarPersonas(porPersona, 'cayo').map((p) => p.id), ['a', 'b'])
    assert.deepEqual(filtrarPersonas(porPersona, 'nocayo').map((p) => p.id), ['c'])
    assert.deepEqual(filtrarPersonas(porPersona, 'falta').map((p) => p.id), ['b'])
    assert.deepEqual(filtrarPersonas(porPersona, 'sin').map((p) => p.id), ['d'])
  })

  test('busca por nombre o área sin importar mayúsculas', () => {
    assert.deepEqual(filtrarPersonas(porPersona, 'todos', 'DOCEN').map((p) => p.id), ['c', 'd'])
  })
})

describe('textos por persona', () => {
  test('iniciales', () => {
    assert.equal(iniciales('Ana María Gómez'), 'AG')
    assert.equal(iniciales('dante'), 'DA')
    assert.equal(iniciales(''), '?')
  })

  test('resultado y lo que pasó después', () => {
    assert.equal(resultadoPersona(porPersona[0]).etiqueta, 'Cayó')
    assert.equal(despuesPersona(porPersona[0]), 'Terminó la explicación y no cayó en el refuerzo')
    assert.equal(despuesPersona(porPersona[1]), 'Le falta terminar la explicación')
    assert.equal(despuesPersona(porPersona[2]), 'Reconoció el engaño')
    assert.equal(despuesPersona(porPersona[3]), 'Todavía no recibió ninguna simulación')
  })
})
