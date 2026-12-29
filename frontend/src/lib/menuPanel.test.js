import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { corrimientoPara, empiezaDeNuevo, gruposDelMenu, seccionActual } from './menuPanel.js'

const secciones = (acceso) => gruposDelMenu(acceso).flatMap((grupo) => grupo.secciones)

describe('menú del panel', () => {
  it('muestra PhishGuard solo a quien administra', () => {
    assert.deepEqual(gruposDelMenu(true).map((grupo) => grupo.id), ['phishguard', 'safelink'])
    assert.deepEqual(gruposDelMenu(false).map((grupo) => grupo.id), ['safelink'])
    assert.deepEqual(gruposDelMenu(null).map((grupo) => grupo.id), ['safelink'])
  })

  it('cada sección se marca a sí misma al abrirla', () => {
    for (const { id, to } of secciones(true)) {
      const [pathname, busqueda = ''] = to.split('?')
      assert.equal(seccionActual({ pathname, search: busqueda ? `?${busqueda}` : '' }, true), id)
    }
    assert.equal(seccionActual({ pathname: '/panel/tablero/' }, true), 'tablero')
  })

  it('en /panel marca lo que se está viendo', () => {
    const panel = { pathname: '/panel' }
    assert.equal(seccionActual(panel, true), 'resumen')
    assert.equal(seccionActual(panel, false), 'revisar')
    assert.equal(seccionActual(panel, null), null)
    assert.equal(seccionActual({ ...panel, elegir: true }, true), null)
    assert.equal(seccionActual({ ...panel, elegir: true }, false), 'revisar')
    assert.equal(seccionActual({ ...panel, search: '?app=safelink' }, true), 'revisar')
    assert.equal(seccionActual({ ...panel, search: '?app=phishguard' }, null), null)
  })

  it('en el perfil no marca ninguna', () => {
    assert.equal(seccionActual({ pathname: '/panel/perfil' }, true), null)
    assert.equal(seccionActual(), null)
  })

  it('solo las de SafeLink empiezan de nuevo al tocarlas otra vez', () => {
    assert.equal(empiezaDeNuevo('/revisar'), true)
    assert.equal(empiezaDeNuevo('/revisar/qr'), true)
    assert.equal(empiezaDeNuevo('/panel/historial'), true)
    assert.equal(empiezaDeNuevo('/panel/campanas'), false)
    assert.equal(empiezaDeNuevo('/panel'), false)
  })

  it('todas las secciones existen en las rutas de la app', () => {
    const app = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8')
    for (const { to } of secciones(true)) {
      const ruta = to.split('?')[0]
      const escrita = ruta.startsWith('/panel/') ? ruta.slice('/panel/'.length) : ruta.slice(1)
      assert.ok(app.includes(`path="${escrita}"`), to)
    }
  })

  it('deja la sección actual al medio sin pasarse de los bordes', () => {
    assert.equal(corrimientoPara({ izquierda: 0, ancho: 80, visible: 390, total: 800 }), 0)
    assert.equal(corrimientoPara({ izquierda: 400, ancho: 90, visible: 390, total: 800 }), 250)
    assert.equal(corrimientoPara({ izquierda: 720, ancho: 80, visible: 390, total: 800 }), 410)
    assert.equal(corrimientoPara({ izquierda: 300, ancho: 80, visible: 1200, total: 800 }), 0)
  })
})
