import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CAPITULOS_PHISHGUARD, DURACION } from './videoPhishguard.js'
import { capituloEn, finDeCapitulo } from './recorridoApp.js'

test('cada capítulo tiene título, texto y un inicio dentro del video', () => {
  assert.equal(CAPITULOS_PHISHGUARD.length, 5)
  for (const capitulo of CAPITULOS_PHISHGUARD) {
    assert.ok(capitulo.titulo.length > 0)
    assert.ok(capitulo.texto.length > 0)
    assert.ok(Number.isFinite(capitulo.inicio))
    assert.ok(capitulo.inicio >= 0 && capitulo.inicio < DURACION)
  }
})

test('los capítulos arrancan en orden y el primero en cero', () => {
  assert.equal(CAPITULOS_PHISHGUARD[0].inicio, 0)
  for (let i = 1; i < CAPITULOS_PHISHGUARD.length; i += 1) {
    assert.ok(CAPITULOS_PHISHGUARD[i].inicio > CAPITULOS_PHISHGUARD[i - 1].inicio)
  }
})

test('el capítulo actual sale del segundo del video', () => {
  assert.equal(capituloEn(0, CAPITULOS_PHISHGUARD), 0)
  assert.equal(capituloEn(CAPITULOS_PHISHGUARD[2].inicio + 1, CAPITULOS_PHISHGUARD), 2)
  assert.equal(capituloEn(DURACION, CAPITULOS_PHISHGUARD), CAPITULOS_PHISHGUARD.length - 1)
  assert.equal(finDeCapitulo(CAPITULOS_PHISHGUARD.length - 1, CAPITULOS_PHISHGUARD, DURACION), DURACION)
})
