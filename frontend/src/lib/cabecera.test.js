import { test } from 'node:test'
import assert from 'node:assert/strict'
import { enlacesCabecera } from './cabecera.js'

test('en la web el menú lleva a las páginas públicas', () => {
  const destinos = enlacesCabecera(false).map((enlace) => enlace.destino)
  assert.deepEqual(destinos, ['/#enfoque', '/personas', '/empresas', '/empresas#precios', '/contacto'])
})

test('en la web, SafeLink queda marcado también en la página que revisa', () => {
  const activos = (pathname) => enlacesCabecera(false).filter((enlace) => enlace.activo(pathname, '')).map((enlace) => enlace.texto)
  for (const pathname of ['/personas', '/revisar', '/revisar/qr']) assert.deepEqual(activos(pathname), ['SafeLink'], pathname)
  assert.deepEqual(activos('/'), [])
})

test('en la app SafeLink y PhishGuard abren las pantallas de la app, no la web', () => {
  const enlaces = enlacesCabecera(true)
  const destino = (texto) => enlaces.find((enlace) => enlace.texto === texto)?.destino
  assert.equal(destino('SafeLink'), '/safelink')
  assert.equal(destino('PhishGuard'), '/phishguard')
  assert.equal(destino('Inicio'), '/')
  assert.ok(!enlaces.some((enlace) => enlace.destino === '/personas' || enlace.destino.startsWith('/empresas')))
})

test('el enlace activo de la app sigue a las subpantallas', () => {
  const safelink = enlacesCabecera(true).find((enlace) => enlace.texto === 'SafeLink')
  assert.equal(safelink.activo('/safelink/qr', ''), true)
  assert.equal(safelink.activo('/perfil', ''), false)
})
