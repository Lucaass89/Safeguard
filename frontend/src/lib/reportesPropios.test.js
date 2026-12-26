import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { ESPERADOS } from './reporteError.js'
import {
  contarReportes,
  estadoReporte,
  faltaElPermiso,
  juntarReportes,
  leerReportes,
  reportesParaBajar,
  textoInvitacion,
} from './reportesPropios.js'

const DENUNCIA = {
  id: 'a1',
  dominio: 'pagos-truchos.com',
  motivo: 'Me pidió la clave',
  estado: 'revisado',
  cierre: 'Lo marcamos en rojo.',
  origin_type: 'web',
  fecha_reporte: '2026-10-04T12:00:00Z',
}

const ERROR = {
  id: 7,
  url: 'https://tienda.com/',
  dominio: 'tienda.com',
  canal: 'enlace',
  nivel: 'amarillo',
  esperado: 'legitimo',
  motivos: ['Motivo'],
  comentario: 'Compro siempre ahí',
  estado: 'pendiente',
  creado_en: '2026-12-20T12:00:00Z',
}

function clienteDePrueba(tablas) {
  const pedidos = []
  return {
    pedidos,
    from(tabla) {
      const pedido = { tabla, filtros: [] }
      pedidos.push(pedido)
      const respuesta = tablas[tabla]
      const consulta = {
        select(columnas, opciones) {
          Object.assign(pedido, { columnas, opciones })
          return consulta
        },
        eq(columna, valor) {
          pedido.filtros.push([columna, valor])
          return consulta
        },
        order: () => consulta,
        limit: () => consulta,
        range: () => consulta,
        then(listo, fallo) {
          const filas = respuesta.filas ?? []
          const salida = respuesta.error
            ? { data: null, count: null, error: respuesta.error, status: respuesta.status ?? 500 }
            : { data: pedido.opciones?.head ? null : filas, count: filas.length, error: null, status: 200 }
          return Promise.resolve(salida).then(listo, fallo)
        },
      }
      return consulta
    },
  }
}

const SIN_PERMISO = { error: { code: '42501', message: 'permission denied for table safelink_errores' }, status: 403 }

describe('mis reportes e invitar', () => {
  test('nombra el estado de cada reporte', () => {
    assert.equal(estadoReporte('pendiente').etiqueta, 'En revisión')
    assert.equal(estadoReporte('revisado').nivel, 'verde')
    assert.equal(estadoReporte('descartado').etiqueta, 'No era un engaño')
    assert.equal(estadoReporte('raro').etiqueta, 'En revisión')
  })

  test('junta lo que se mandó con «Reportar» con las denuncias viejas, lo más nuevo primero', () => {
    const [nuevo, viejo] = juntarReportes([DENUNCIA], [ERROR])
    assert.equal(nuevo.titulo, 'tienda.com')
    assert.equal(nuevo.texto, 'Dio «Precaución» y marcaste que es legítimo.')
    assert.equal(nuevo.comentario, 'Compro siempre ahí')
    assert.equal(nuevo.estado.etiqueta, 'En revisión')
    assert.equal(viejo.titulo, 'pagos-truchos.com')
    assert.equal(viejo.texto, 'Me pidió la clave')
    assert.equal(viejo.cierre, 'Lo marcamos en rojo.')
    assert.notEqual(nuevo.id, viejo.id)
    assert.deepEqual(juntarReportes(null, undefined), [])
  })

  test('un mensaje o un archivo sin dominio dice qué era', () => {
    const [mensaje, archivo] = juntarReportes([], [
      { ...ERROR, id: 1, canal: 'whatsapp', dominio: null },
      { ...ERROR, id: 2, canal: 'archivo', dominio: null, creado_en: '2026-12-01T12:00:00Z' },
    ])
    assert.equal(mensaje.titulo, 'Un mensaje')
    assert.equal(archivo.titulo, 'Un archivo')
  })

  test('hay una frase para cada opción de «Reportar»', () => {
    for (const { id } of ESPERADOS) {
      const [reporte] = juntarReportes([], [{ ...ERROR, esperado: id }])
      assert.match(reporte.texto, /^Dio «Precaución» y marcaste .+\.$/)
    }
  })

  test('un reporte descartado no dice que no era un engaño si la queja era otra', () => {
    const [reporte] = juntarReportes([], [{ ...ERROR, estado: 'descartado' }])
    assert.equal(reporte.estado.etiqueta, 'Sin cambios')
  })

  test('lee las dos tablas y solo lo de esa cuenta', async () => {
    const cliente = clienteDePrueba({ safelink_reportes: { filas: [DENUNCIA] }, safelink_errores: { filas: [ERROR] } })
    const { reportes, error } = await leerReportes(cliente, 'u1')
    assert.equal(error, false)
    assert.deepEqual(reportes.map((reporte) => reporte.titulo), ['tienda.com', 'pagos-truchos.com'])
    for (const pedido of cliente.pedidos) assert.deepEqual(pedido.filtros, [['usuario_id', 'u1']])
    assert.deepEqual(await contarReportes(cliente, 'u1'), { cantidad: 2, error: false })
    assert.equal((await reportesParaBajar(cliente, 'u1')).data.length, 2)
  })

  test('si la base todavía no deja leer los reportes nuevos, muestra los que puede', async () => {
    const cliente = clienteDePrueba({ safelink_reportes: { filas: [DENUNCIA] }, safelink_errores: SIN_PERMISO })
    assert.deepEqual((await leerReportes(cliente, 'u1')).reportes.map((reporte) => reporte.titulo), ['pagos-truchos.com'])
    assert.deepEqual(await contarReportes(cliente, 'u1'), { cantidad: 1, error: false })
    assert.deepEqual((await reportesParaBajar(cliente, 'u1')).data, [DENUNCIA])
    assert.equal(faltaElPermiso({ error: { message: '' }, status: 403 }), true)
    assert.equal(faltaElPermiso({ error: null, status: 200 }), false)
  })

  test('sin conexión avisa en vez de decir que no reportaste nada', async () => {
    const corte = { error: { code: '', message: 'TypeError: Failed to fetch' }, status: 0 }
    const cliente = clienteDePrueba({ safelink_reportes: { filas: [] }, safelink_errores: corte })
    assert.deepEqual(await leerReportes(cliente, 'u1'), { reportes: [], error: true })
    assert.deepEqual(await contarReportes(cliente, 'u1'), { cantidad: null, error: true })
    assert.deepEqual(await reportesParaBajar(cliente, 'u1'), { data: null, error: true })
  })

  test('el texto para invitar lleva el enlace y el primer nombre', () => {
    const texto = textoInvitacion('Ana Prueba')
    assert.match(texto, /https:\/\/safeguard-ar\.vercel\.app\/personas/)
    assert.match(texto, /Te lo recomienda Ana\.$/)
    assert.doesNotMatch(textoInvitacion(''), /recomienda/)
  })
})
