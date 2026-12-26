import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { cifraPhishGuard, cifraSafeLink, datoPhishGuard, datoSafeLink } from './elegirApp.js'

describe('datoSafeLink', () => {
  test('sin revisiones', () => {
    assert.equal(datoSafeLink({ total: 0 }), 'Todavía no revisaste nada')
    assert.equal(datoSafeLink({ total: 0, error: true }), 'No pudimos contar tus revisiones')
  })

  test('cuenta revisiones y engaños en singular y plural', () => {
    assert.equal(datoSafeLink({ total: 39, peligrosos: 4 }), '39 revisiones · 4 engaños frenados')
    assert.equal(datoSafeLink({ total: 1, peligrosos: 1 }), '1 revisión · 1 engaño frenado')
    assert.equal(datoSafeLink({ total: 3, peligrosos: 0 }), '3 revisiones · ningún engaño por ahora')
  })
})

describe('datoPhishGuard', () => {
  test('sin datos todavía no dice nada', () => {
    assert.equal(datoPhishGuard(null), '')
  })

  test('sin campañas ni correos', () => {
    assert.equal(datoPhishGuard({ eventos: [], campanas: [] }), 'Todavía no armaste ninguna campaña')
    assert.equal(datoPhishGuard({ eventos: [], campanas: [{}] }), '1 campaña · todavía no salió ningún correo')
  })

  test('calcula el porcentaje que tocó el enlace', () => {
    const tablero = {
      campanas: [{}, {}],
      eventos: [{ hizo_clic: true }, { hizo_clic: false }, { hizo_clic: false }, { hizo_clic: false }],
    }
    assert.equal(datoPhishGuard(tablero), '2 campañas · 25 % tocó el enlace')
  })
})

describe('cifraSafeLink', () => {
  test('sin revisiones invita a probar', () => {
    assert.deepEqual(cifraSafeLink({ total: 0 }), {
      cifra: '',
      unidad: '',
      detalle: 'Todavía no revisaste nada. Probá con algo que te llegó.',
    })
    assert.equal(cifraSafeLink().cifra, '')
    assert.equal(cifraSafeLink({ error: true }).detalle, 'No pudimos contar tus revisiones.')
  })

  test('muestra el total grande y los engaños frenados', () => {
    assert.deepEqual(cifraSafeLink({ total: 1, peligrosos: 0 }), { cifra: '1', unidad: 'revisión', detalle: 'Ningún engaño por ahora' })
    assert.deepEqual(cifraSafeLink({ total: 1240, peligrosos: 1 }), { cifra: '1.240', unidad: 'revisiones', detalle: 'Frenaste 1 engaño' })
    assert.equal(cifraSafeLink({ total: 5, peligrosos: 2 }).detalle, 'Frenaste 2 engaños')
  })
})

describe('cifraPhishGuard', () => {
  const campana = (id, nombre, fecha) => ({ id, nombre_campana: nombre, creado_en: fecha })
  const evento = (campanaId, clic) => ({ campana_id: campanaId, empleado_id: `${campanaId}-${Math.random()}`, hizo_clic: clic })

  test('sin tablero todavía no dice nada', () => {
    assert.equal(cifraPhishGuard(null), null)
  })

  test('sin simulaciones dice qué falta', () => {
    assert.equal(cifraPhishGuard({ empleados: [], campanas: [], eventos: [] }).detalle, 'Cargá a tu equipo y armá la primera simulación.')
    assert.equal(
      cifraPhishGuard({ empleados: [{ id: 'e1' }], campanas: [campana('c1', 'Prueba', '2026-12-01')], eventos: [] }).detalle,
      'Tu equipo está cargado: armá la primera simulación.',
    )
  })

  test('usa la última campaña y la compara con la anterior', () => {
    const tablero = {
      empleados: [{ id: 'e1' }],
      campanas: [campana('c1', 'Paquete retenido', '2026-10-01'), campana('c2', 'Aviso del banco', '2026-12-01')],
      eventos: [
        evento('c1', true), evento('c1', true), evento('c1', false), evento('c1', false),
        evento('c2', true), evento('c2', false), evento('c2', false), evento('c2', false),
      ],
    }
    const cifra = cifraPhishGuard(tablero)
    assert.equal(cifra.cifra, '25 %')
    assert.equal(cifra.unidad, 'tocó el enlace')
    assert.equal(cifra.detalle, 'en «Aviso del banco»')
    assert.deepEqual(cifra.diferencia, { texto: '25 puntos menos que la anterior', tono: 'mejor' })
  })
})
