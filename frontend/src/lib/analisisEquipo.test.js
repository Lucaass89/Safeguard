import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  cifrasEquipo,
  deQuienesCayeron,
  despuesPersona,
  evolucionCampanas,
  filtrarPersonas,
  filtroPedido,
  FILTROS_PERSONAS,
  iniciales,
  lecturaEvolucion,
  mapaDeCalor,
  nivelDeCalor,
  NIVELES_CALOR,
  notaDelGrafico,
  PUNTOS_DEL_GRAFICO,
  recomendaciones,
  resultadoPersona,
  vecesPersona,
} from './analisisEquipo.js'
import { cantidadCampanas, periodoDelInforme, resumenDelInforme } from './informe.js'
import { areasConPorcentaje } from './tableroEquipo.js'

const AHORA = new Date('2026-12-04T12:00:00Z').getTime()
const HOY = '2026-12-04T09:00:00Z'

const porPersona = [
  { id: 'a', nombre: 'Ana Gómez', departamento: 'Administración', resultado: 'mejoro', recibio: 2, veces: 1, falta: false },
  { id: 'b', nombre: 'Bruno Paz', departamento: 'Administración', resultado: 'cayo', recibio: 2, veces: 2, falta: true },
  { id: 'c', nombre: 'Carla Ruiz', departamento: 'Docentes', resultado: 'nocayo', recibio: 1, veces: 0, falta: false, reconocio: true },
  { id: 'd', nombre: 'Dante', departamento: 'Docentes', resultado: 'sin', recibio: 0, veces: 0, falta: false },
]

const porArea = [
  { area: 'Docentes', total: 2, cayo: 0, noCayo: 1 },
  { area: 'Administración', total: 2, cayo: 1, noCayo: 1 },
]

test('si nadie cayó no se dice que el 0 % terminó la explicación', () => {
  assert.deepEqual(deQuienesCayeron({ cayeron: 0, pctCapacitados: 0, mejoraron: 0 }), { explicacion: '—', sinRecaer: '—' })
  assert.deepEqual(deQuienesCayeron({ cayeron: 4, pctCapacitados: 75, mejoraron: 1 }), { explicacion: '75 %', sinRecaer: '1 de 4' })
  assert.deepEqual(deQuienesCayeron({ cayeron: 2, pctCapacitados: 0, mejoraron: 0 }), { explicacion: '0 %', sinRecaer: '0 de 2' })
})

describe('cifrasEquipo', () => {
  test('cuenta solo a quienes recibieron una simulación', () => {
    assert.deepEqual(cifrasEquipo(porPersona), {
      personas: 4,
      evaluadas: 3,
      cayeron: 2,
      pctCayeron: 67,
      faltan: 1,
      pctCapacitados: 50,
      mejoraron: 1,
    })
  })

  test('si a nadie le falta la explicación, la terminó el 100 %', () => {
    const cifras = cifrasEquipo(porPersona.map((persona) => ({ ...persona, falta: false })))
    assert.equal(cifras.faltan, 0)
    assert.equal(cifras.pctCapacitados, 100)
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

  test('las trae todas: compara con la primera de verdad y no con la primera del gráfico', () => {
    const muchas = Array.from({ length: 12 }, (_, i) => ({
      id: `c${i}`,
      nombre_campana: `Campaña ${i + 1}`,
      creado_en: new Date(Date.UTC(2026, i, 5)).toISOString(),
    }))
    const caen = [1, 1, 1, 1, 10, 9, 8, 7, 6, 5, 4, 3]
    const eventos = muchas.flatMap((campana, i) =>
      Array.from({ length: 10 }, (_, persona) => ({ campana_id: campana.id, hizo_clic: persona < caen[i] })),
    )
    const evolucion = evolucionCampanas(muchas, eventos)
    const ahora = Date.UTC(2027, 0, 5)
    assert.equal(evolucion.length, 12)
    assert.equal(cantidadCampanas(evolucion), '12 campañas')
    assert.equal(periodoDelInforme(evolucion), 'Del 4 de enero al 4 de diciembre de 2026')
    assert.equal(resumenDelInforme(evolucion, ahora), 'Cae más gente que al principio: pasó de 10 % a 30 % en 12 campañas. Conviene reforzar.')
    assert.equal(
      notaDelGrafico(evolucion, ahora),
      '% que cayó en las últimas 8 campañas. En la primera fue 10 %. Cae más gente que al principio: conviene reforzar.',
    )
    assert.equal(
      notaDelGrafico(evolucion.slice(-PUNTOS_DEL_GRAFICO), ahora),
      '% que cayó en cada campaña. Cada vez cae menos gente: el equipo está aprendiendo.',
    )
    assert.equal(mapaDeCalor({ areas: [], empleados: [], eventos, campanas: muchas }).columnas.length, 4)
  })
})

describe('lecturaEvolucion', () => {
  test('compara la primera con la última', () => {
    assert.match(lecturaEvolucion([{ porcentaje: 50 }, { porcentaje: 25 }]), /está aprendiendo/)
    assert.match(lecturaEvolucion([{ porcentaje: 25 }, { porcentaje: 50 }]), /conviene reforzar/)
    assert.match(lecturaEvolucion([{ porcentaje: 25 }, { porcentaje: 25 }]), /^Se mantiene igual/)
  })

  test('no saca conclusiones de una campaña que recién salió', () => {
    const puntos = [{ porcentaje: 50, fecha: '2026-10-01T10:00:00Z' }, { porcentaje: 0, fecha: HOY }]
    assert.equal(lecturaEvolucion(puntos, AHORA), 'La última recién salió: todavía puede cambiar.')
    const tres = [{ porcentaje: 50, fecha: '2026-09-01T10:00:00Z' }, { porcentaje: 60, fecha: '2026-10-01T10:00:00Z' }, { porcentaje: 0, fecha: HOY }]
    assert.match(lecturaEvolucion(tres, AHORA), /conviene reforzar/)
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
    assert.equal(lista[0].texto, 'Es el área donde más gente cayó la última vez: 1 de 2 (50 %).')
    assert.match(lista[1].titulo, /^1 persona cayó/)
    assert.match(lista[2].texto, /de 50 % a 25 %/)
  })

  test('habla de una persona o de varias, según cuántas sean', () => {
    const [una] = recomendaciones({ areas: [], porPersona, evolucion: [] })
    assert.match(una.texto, /^Mandásela desde Campañas, con «Copiar la explicación»/)
    const [varias] = recomendaciones({ areas: [], porPersona: [{ falta: true }, { falta: true }], evolucion: [] })
    assert.equal(varias.titulo, '2 personas cayeron y no terminaron la explicación.')
    assert.match(varias.texto, /^Mandásela a cada una desde Campañas/)
  })

  test('la cantidad que avisa es la misma que muestra el filtro', () => {
    const lista = recomendaciones({ areas: [], porPersona, evolucion: [] })
    const aviso = lista.find((item) => item.id === 'capacitacion')
    assert.ok(aviso.titulo.startsWith(`${filtrarPersonas(porPersona, 'falta').length} persona`))
    assert.equal(aviso.accion.destino, 'falta')
  })

  test('una campaña que recién salió con 0 % no cuenta como mejora ni pide algo más difícil', () => {
    const evolucion = [{ porcentaje: 50, fecha: '2026-10-01T10:00:00Z' }, { porcentaje: 0, fecha: HOY }]
    assert.deepEqual(recomendaciones({ areas: [], porPersona: [], evolucion, ahora: AHORA }), [])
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
    assert.deepEqual(filtrarPersonas(porPersona, 'todos').map((p) => p.id), ['a', 'b', 'c', 'd'])
    assert.deepEqual(filtrarPersonas(porPersona, 'cayo').map((p) => p.id), ['b'])
    assert.deepEqual(filtrarPersonas(porPersona, 'mejoro').map((p) => p.id), ['a'])
    assert.deepEqual(filtrarPersonas(porPersona, 'nocayo').map((p) => p.id), ['c'])
    assert.deepEqual(filtrarPersonas(porPersona, 'falta').map((p) => p.id), ['b'])
    assert.deepEqual(filtrarPersonas(porPersona, 'sin').map((p) => p.id), ['d'])
  })

  test('cada filtro trae a quienes tienen ese mismo rótulo en la tabla', () => {
    for (const { id, etiqueta } of FILTROS_PERSONAS.filter((opcion) => !['todos', 'falta'].includes(opcion.id))) {
      const personas = filtrarPersonas(porPersona, id)
      assert.ok(personas.length > 0, id)
      assert.ok(personas.every((persona) => resultadoPersona(persona).etiqueta === etiqueta), id)
    }
  })

  test('el inicio del panel puede pedir un filtro que exista', () => {
    assert.equal(filtroPedido({ filtro: 'falta' }), 'falta')
    assert.equal(filtroPedido({ filtro: 'otro' }), 'todos')
    assert.equal(filtroPedido(null), 'todos')
  })

  test('busca por nombre o área sin importar mayúsculas', () => {
    assert.deepEqual(filtrarPersonas(porPersona, 'todos', 'DOCEN').map((p) => p.id), ['c', 'd'])
  })

  test('busca a alguien aunque escribas el nombre sin la tilde', () => {
    const equipo = [{ id: 's', nombre: 'Sofía Núñez', email: 's@x.com', departamento: 'Administración', resultado: 'cayo' }]
    assert.equal(filtrarPersonas(equipo, 'todos', 'sofia nunez').length, 1)
    assert.equal(filtrarPersonas(equipo, 'cayo', 'administracion').length, 1)
    assert.equal(filtrarPersonas(equipo, 'nocayo', 'sofia').length, 0)
  })
})

describe('textos por persona', () => {
  test('iniciales', () => {
    assert.equal(iniciales('Ana María Gómez'), 'AG')
    assert.equal(iniciales('dante'), 'DA')
    assert.equal(iniciales(''), '?')
  })

  test('resultado y lo que pasó después', () => {
    assert.deepEqual(resultadoPersona(porPersona[0]), { etiqueta: 'Mejoró', tono: 'verde' })
    assert.equal(despuesPersona(porPersona[0]), 'Terminó la explicación')
    assert.deepEqual(resultadoPersona(porPersona[1]), { etiqueta: 'Cayó', tono: 'rojo' })
    assert.equal(despuesPersona(porPersona[1]), 'Le falta terminar la explicación')
    assert.deepEqual(resultadoPersona(porPersona[2]), { etiqueta: 'No cayó', tono: 'verde' })
    assert.equal(despuesPersona(porPersona[2]), 'Reconoció el engaño')
    assert.deepEqual(resultadoPersona(porPersona[3]), { etiqueta: 'Sin campaña', tono: 'gris' })
    assert.equal(despuesPersona(porPersona[3]), 'Todavía no recibió ninguna simulación')
  })

  test('las veces que cayó, cuando recibió más de una', () => {
    assert.equal(vecesPersona({ veces: 1, recibio: 3 }), 'Cayó 1 de 3 veces')
    assert.equal(vecesPersona({ veces: 1, recibio: 1 }), '')
    assert.equal(vecesPersona({ veces: 0, recibio: 3 }), '')
  })
})
