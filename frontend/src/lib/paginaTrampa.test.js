import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { esTienda, paginaTrampa } from './paginaTrampa.js'
import { TEMAS_GENERADOR } from './generarPlantilla.js'

const CATEGORIAS = ['BANCO', 'ORGANISMO', 'PAQUETE', 'COLEGIO', 'RRHH', 'CEO', 'AMENAZA_REAL']

describe('la página a la que lleva el enlace', () => {
  test('cada categoría abre su página, con algo para completar y un botón', () => {
    const vistas = new Set()
    for (const categoria of CATEGORIAS) {
      const pagina = paginaTrampa({ categoria, remitente: '' })
      assert.ok(pagina.marca && pagina.seccion && pagina.titulo && pagina.texto && pagina.boton, categoria)
      assert.ok(pagina.campos.length >= 2, categoria)
      assert.equal(new Set(pagina.campos.map((campo) => campo.id)).size, pagina.campos.length, categoria)
      assert.equal('firmaElRemitente' in pagina, false)
      vistas.add(pagina.id)
    }
    assert.equal(vistas.size, CATEGORIAS.length)
    assert.equal(paginaTrampa({ categoria: 'OTRA' }).id, 'general')
    assert.equal(paginaTrampa().id, 'general')
  })

  test('los temas que arma Cebo tienen su página propia o la tienda', () => {
    for (const { id } of TEMAS_GENERADOR) {
      assert.ok(esTienda(id) || paginaTrampa({ categoria: id }).id !== 'general', id)
    }
  })

  test('lleva el nombre de quien firma el mensaje', () => {
    assert.equal(paginaTrampa({ categoria: 'BANCO', remitente: 'Banco Aurora <seguridad@bancoaurora-acceso.com>' }).marca, 'Banco Aurora')
    assert.equal(paginaTrampa({ categoria: 'PAQUETE', remitente: 'Rutamax' }).marca, 'Rutamax')
    assert.equal(paginaTrampa({ categoria: 'ORGANISMO', remitente: 'Agencia de Recaudación' }).marca, 'Agencia de Recaudación')
  })

  test('si quien firma es una dirección o un cargo, usa un nombre genérico', () => {
    assert.equal(paginaTrampa({ categoria: 'PAQUETE', remitente: 'soporte@envios-rutasur.com' }).marca, 'Seguimiento de envíos')
    assert.equal(paginaTrampa({ categoria: 'RRHH', remitente: 'rrhh@empresa-interna-soporte.com' }).marca, 'Recursos Humanos')
    assert.equal(paginaTrampa({ categoria: 'OTRA', remitente: 'Soporte pagos-seguridad-ar.com' }).marca, 'Tu cuenta')
    assert.equal(paginaTrampa({ categoria: 'CEO', remitente: 'Director' }).marca, 'Pagos a proveedores')
    assert.equal(paginaTrampa({ categoria: 'COLEGIO', remitente: 'Dirección' }).marca, 'Portal de familias')
    assert.equal(paginaTrampa({ categoria: 'BANCO', remitente: '   ' }).marca, 'Home banking')
  })

  test('nunca pide una tarjeta ni un código, para no acercarse a un dato que alguien cargue de verdad', () => {
    for (const categoria of [...CATEGORIAS, 'OTRA']) {
      const texto = JSON.stringify(paginaTrampa({ categoria }))
      assert.doesNotMatch(texto, /tarjeta|CVV|vencimiento|token|código|CBU/i, categoria)
    }
  })

  test('solo la tienda lleva a la tienda', () => {
    assert.equal(esTienda('TIENDA'), true)
    assert.equal(esTienda('MERCADOLIBRE'), true)
    assert.equal(esTienda('BANCO'), false)
    assert.equal(esTienda(undefined), false)
  })

  test('ninguna página delata que es una práctica antes de tiempo', () => {
    for (const categoria of [...CATEGORIAS, 'OTRA']) {
      assert.doesNotMatch(JSON.stringify(paginaTrampa({ categoria })), /simulaci|práctica|ejercicio|no se guarda|PhishGuard|SafeGuard/i)
    }
    const trampa = readFileSync(new URL('../components/PaginaTrampa.jsx', import.meta.url), 'utf8')
    assert.doesNotMatch(trampa, /simulaci[oó]n|no se guarda|PhishGuard|SafeGuard/i)
  })
})
