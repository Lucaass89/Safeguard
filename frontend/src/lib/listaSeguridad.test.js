import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { estadoLista, guardarHechas, leerHechas, TAREAS } from './listaSeguridad.js'

function memoria() {
  const datos = {}
  return { getItem: (c) => datos[c] ?? null, setItem: (c, v) => { datos[c] = v } }
}

describe('lista de seguridad', () => {
  test('cada tarea dice qué hacer', () => {
    for (const tarea of TAREAS) {
      assert.ok(tarea.titulo && tarea.como)
    }
  })

  test('cuenta lo hecho', () => {
    const estado = estadoLista(['whatsapp', 'bloqueo'])
    assert.equal(estado.listas, 2)
    assert.equal(estado.total, TAREAS.length)
    assert.equal(estado.completa, false)
    assert.equal(estado.tareas.find((t) => t.id === 'whatsapp').hecha, true)
  })

  test('el aviso del portapapeles se marca solo si está activo', () => {
    assert.equal(estadoLista([], { portapapeles: true }).listas, 1)
    assert.equal(estadoLista(['portapapeles']).listas, 1)
  })

  test('en la web no cuenta lo que solo existe en la app', () => {
    const estado = estadoLista(['whatsapp', 'portapapeles'], { enWeb: true })
    assert.equal(estado.total, TAREAS.length - 1)
    assert.equal(estado.listas, 1)
    assert.equal(estado.tareas.some((t) => t.id === 'portapapeles'), false)
    const todas = TAREAS.filter((t) => !t.soloApp).map((t) => t.id)
    assert.equal(estadoLista(todas, { enWeb: true }).completa, true)
  })

  test('completa con todo', () => {
    assert.equal(estadoLista(TAREAS.map((t) => t.id)).completa, true)
  })

  test('guarda y descarta ids que no existen', () => {
    const m = memoria()
    guardarHechas(['whatsapp', 'inventada'], m)
    assert.deepEqual(leerHechas(m), ['whatsapp'])
  })
})
