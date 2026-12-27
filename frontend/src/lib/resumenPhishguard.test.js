import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  areasParaReforzar,
  campanasConDatos,
  campanasHechas,
  embudoCampana,
  equipoDeHoy,
  fraseCampana,
  pasoActual,
  pasosPhishguard,
  textoDiferencia,
  ultimaCampana,
} from './resumenPhishguard.js'

const tablero = {
  empleados: [
    { id: 'a', departamento: 'Administración' },
    { id: 'b', departamento: 'Administración' },
    { id: 'c', departamento: 'Docentes' },
    { id: 'd', departamento: 'Docentes' },
  ],
  campanas: [
    { id: 'c1', nombre_campana: 'Primera', canal: 'correo', creado_en: '2026-10-01T10:00:00Z' },
    { id: 'c2', nombre_campana: 'Bono de fin de año', canal: 'correo', creado_en: '2026-11-12T10:00:00Z' },
    { id: 'c3', nombre_campana: 'Sin enviar', canal: 'correo', creado_en: '2026-11-20T10:00:00Z' },
  ],
  eventos: [
    { campana_id: 'c1', empleado_id: 'a', hizo_clic: true },
    { campana_id: 'c1', empleado_id: 'b', hizo_clic: true },
    { campana_id: 'c1', empleado_id: 'c', hizo_clic: false },
    { campana_id: 'c1', empleado_id: 'd', hizo_clic: false },
    { campana_id: 'c2', empleado_id: 'a', hizo_clic: true, ingreso_datos: true, completo_capacitacion: true },
    { campana_id: 'c2', empleado_id: 'b', hizo_clic: false },
    { campana_id: 'c2', empleado_id: 'c', hizo_clic: false },
    { campana_id: 'c2', empleado_id: 'd', hizo_clic: false },
  ],
}

describe('campanasConDatos y ultimaCampana', () => {
  test('ignora las campañas sin correos y ordena de la más nueva', () => {
    assert.deepEqual(campanasConDatos(tablero).map((campana) => campana.id), ['c2', 'c1'])
  })

  test('arma la última con su comparación contra la anterior', () => {
    const ultima = ultimaCampana(tablero)
    assert.equal(ultima.nombre, 'Bono de fin de año')
    assert.equal(ultima.recibieron, 4)
    assert.equal(ultima.clics, 1)
    assert.equal(ultima.datos, 1)
    assert.equal(ultima.capacitacion, 1)
    assert.equal(ultima.porcentaje, 25)
    assert.equal(ultima.diferencia, -25)
  })

  test('un refuerzo programado se cuenta recién cuando sale', () => {
    const refuerzo = { id: 'r1', nombre_campana: 'Refuerzo · Primera', es_refuerzo: true, creado_en: '2026-10-02T10:00:00Z' }
    const conRefuerzo = { ...tablero, campanas: [...tablero.campanas, refuerzo] }
    assert.equal(campanasHechas(tablero), 3)
    assert.equal(campanasHechas(conRefuerzo), 3)
    assert.equal(pasosPhishguard(conRefuerzo).find((paso) => paso.id === 'simulacion').detalle, '3 campañas')
    assert.equal(campanasHechas({ ...conRefuerzo, eventos: [...tablero.eventos, { campana_id: 'r1', empleado_id: 'a' }] }), 4)
    assert.equal(campanasHechas(null), 0)
  })

  test('avisa si la última recién salió', () => {
    const ahora = new Date('2026-11-13T10:00:00Z').getTime()
    assert.equal(ultimaCampana(tablero, ahora).reciente, true)
    assert.equal(ultimaCampana(tablero, ahora + 3 * 86_400_000).reciente, false)
  })

  test('la explicación cuenta solo a quienes tocaron el enlace', () => {
    const raro = { ...tablero, eventos: tablero.eventos.map((evento) => ({ ...evento, completo_capacitacion: true })) }
    assert.equal(ultimaCampana(raro).capacitacion, 1)
  })

  test('sin datos no hay última campaña', () => {
    assert.equal(ultimaCampana({ campanas: [], eventos: [] }), null)
    assert.equal(ultimaCampana(null), null)
  })
})

describe('areasParaReforzar', () => {
  test('cuenta el último resultado de cada persona y marca la peor área', () => {
    const areas = areasParaReforzar(tablero)
    assert.deepEqual(areas[0], { area: 'Administración', total: 2, cayo: 1, noCayo: 1, evaluadas: 2, porcentaje: 50, reforzar: true })
    assert.deepEqual(areas[1], { area: 'Docentes', total: 2, cayo: 0, noCayo: 2, evaluadas: 2, porcentaje: 0, reforzar: false })
  })

  test('si nadie tocó el enlace no marca ninguna', () => {
    const limpio = { ...tablero, eventos: tablero.eventos.map((evento) => ({ ...evento, hizo_clic: false, ingreso_datos: false })) }
    assert.ok(areasParaReforzar(limpio).every((area) => !area.reforzar))
  })
})

describe('pasosPhishguard', () => {
  test('marca lo hecho y propone un refuerzo para la peor área', () => {
    const pasos = pasosPhishguard(tablero)
    assert.deepEqual(pasos.map((paso) => paso.hecho), [true, true, true, false])
    assert.equal(pasos[3].detalle, 'Para Administración')
    assert.deepEqual(pasos[3].estado, { area: 'Administración' })
    assert.equal(pasoActual(pasos), 3)
  })

  test('sin equipo el paso actual es el primero', () => {
    assert.equal(pasoActual(pasosPhishguard({ empleados: [], campanas: [], eventos: [] })), 0)
  })
})

describe('fraseCampana y textoDiferencia', () => {
  test('resume la última campaña', () => {
    assert.equal(
      fraseCampana(ultimaCampana(tablero)),
      'En «Bono de fin de año», 1 de 4 personas tocó el enlace y 1 cargó datos. Terminó la explicación.',
    )
  })

  test('dice cuántas terminaron la explicación, sin dar por hecho que la vieron', () => {
    const base = { nombre: 'Bono', recibieron: 9, datos: 0 }
    const cierre = (clics, capacitacion) => fraseCampana({ ...base, clics, capacitacion }).split('nadie cargó datos.')[1]
    assert.equal(cierre(0, 0), '')
    assert.equal(cierre(1, 0), ' Todavía no terminó la explicación.')
    assert.equal(cierre(3, 0), ' Todavía nadie terminó la explicación.')
    assert.equal(cierre(3, 1), ' 1 de 3 terminó la explicación.')
    assert.equal(cierre(3, 2), ' 2 de 3 terminaron la explicación.')
    assert.equal(cierre(3, 3), ' Las 3 terminaron la explicación.')
  })

  test('sin campañas invita a empezar', () => {
    assert.match(fraseCampana(null), /^Todavía no salió ninguna simulación/)
  })

  test('dice si mejoró o empeoró', () => {
    assert.deepEqual(textoDiferencia(-12), { texto: '12 puntos menos que la anterior', tono: 'mejor' })
    assert.deepEqual(textoDiferencia(1), { texto: '1 punto más que la anterior', tono: 'peor' })
    assert.deepEqual(textoDiferencia(0), { texto: 'Igual que la anterior', tono: 'igual' })
    assert.equal(textoDiferencia(null), null)
    assert.deepEqual(textoDiferencia(-20, true), { texto: 'Recién salió: todavía puede cambiar', tono: 'igual' })
  })
})

describe('embudoCampana', () => {
  test('cuenta qué pasó con el mensaje, paso por paso', () => {
    const filas = embudoCampana({ recibieron: 24, clics: 3, datos: 1, capacitacion: 2 })
    assert.deepEqual(
      filas.map((fila) => [fila.id, fila.valor, fila.ancho, fila.tono]),
      [
        ['recibieron', 24, 100, 'base'],
        ['clics', 3, 13, 'rojo'],
        ['datos', 1, 4, 'rojo'],
        ['explicacion', 2, 8, 'verde'],
      ],
    )
    assert.equal(filas[1].detalle, '13 % de quienes lo recibieron')
    assert.equal(filas[3].detalle, '2 de 3 que tocaron el enlace')
  })

  test('si nadie tocó el enlace no hace falta la explicación', () => {
    const filas = embudoCampana({ recibieron: 1, clics: 0, datos: 0, capacitacion: 0 })
    assert.equal(filas[0].detalle, '1 persona')
    assert.equal(filas[3].detalle, 'Nadie tuvo que verla')
  })

  test('sin campaña no hay embudo', () => {
    assert.deepEqual(embudoCampana(null), [])
  })
})

describe('la tarjeta del equipo en el inicio de la app', () => {
  const campana = (datos) => ({ enviados: 10, clics: 2, capacitados: 1, reciente: false, ...datos })

  test('compara con la última campaña que le llegó a alguien', () => {
    const equipo = equipoDeHoy([campana({ id: 'c3' }), campana({ id: 'c2', enviados: 0, clics: 0 }), campana({ id: 'c1', clics: 5 })])
    assert.equal(equipo.ultima.id, 'c3')
    assert.equal(equipo.porcentaje, 20)
    assert.deepEqual(equipo.cambio, { texto: '30 puntos menos que la anterior', tono: 'mejor' })
  })

  test('cuenta la explicación solo entre quienes tocaron el enlace, igual que el panel', () => {
    assert.equal(equipoDeHoy([campana()]).explicacion, '1 de 2 terminó la explicación.')
    assert.equal(equipoDeHoy([campana({ capacitados: 2 })]).explicacion, 'Las 2 terminaron la explicación.')
    assert.equal(equipoDeHoy([campana({ clics: 0, capacitados: 0 })]).explicacion, '')
  })

  test('si la nueva todavía no salió muestra la anterior', () => {
    assert.equal(equipoDeHoy([campana({ id: 'c2', enviados: 0, clics: 0 }), campana({ id: 'c1' })]).ultima.id, 'c1')
  })

  test('una campaña recién salida no se festeja como una mejora', () => {
    const equipo = equipoDeHoy([campana({ id: 'c2', clics: 0, reciente: true }), campana({ id: 'c1', clics: 5 })])
    assert.equal(equipo.cambio.texto, 'Recién salió: todavía puede cambiar')
  })

  test('sin nada enviado no hay tarjeta y con una sola no compara', () => {
    assert.equal(equipoDeHoy([]), null)
    assert.equal(equipoDeHoy(null), null)
    assert.equal(equipoDeHoy([campana({ enviados: 0, clics: 0 })]), null)
    assert.equal(equipoDeHoy([campana({ id: 'c1' })]).cambio, null)
  })
})
