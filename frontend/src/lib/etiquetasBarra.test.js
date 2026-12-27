import assert from 'node:assert/strict'
import test from 'node:test'
import { achicarEtiquetas, SEPARACION } from './etiquetasBarra.js'

const NOMBRES = [34, 49, 51, 77, 34]
const LETRA = 13.5

function barra(ancho, letra = 1) {
  const columna = ancho / NOMBRES.length
  return NOMBRES.map((nombre, indice) => ({ centro: columna * (indice + 0.5), ancho: nombre * letra }))
}

function seTocan(etiquetas, factor, letra) {
  return etiquetas.slice(1).some((etiqueta, indice) => {
    const anterior = etiquetas[indice]
    const hueco = etiqueta.centro - anterior.centro - ((etiqueta.ancho + anterior.ancho) / 2) * factor
    return hueco < letra * factor * SEPARACION - 0.01
  })
}

test('con la letra común los nombres de la barra quedan como están', () => {
  assert.equal(achicarEtiquetas(barra(412), 412, LETRA), 1)
  assert.equal(achicarEtiquetas(barra(360), 360, LETRA), 1)
})

test('con la letra del celular agrandada los nombres no se tocan', () => {
  for (const ancho of [320, 360, 393, 412, 640]) {
    for (const letra of [1, 1.15, 1.3, 1.5, 1.8, 2]) {
      const etiquetas = barra(ancho, letra)
      const factor = achicarEtiquetas(etiquetas, ancho, LETRA * letra)
      assert.ok(factor > 0 && factor <= 1)
      assert.equal(seTocan(etiquetas, factor, LETRA * letra), false, `${ancho} px con la letra ×${letra}`)
    }
  }
})

test('acostado y con la letra al doble, dos nombres seguidos no se leen como uno solo', () => {
  const etiquetas = barra(640, 2)
  const factor = achicarEtiquetas(etiquetas, 640, LETRA * 2)
  const hueco = etiquetas[3].centro - etiquetas[2].centro - ((etiquetas[3].ancho + etiquetas[2].ancho) / 2) * factor
  assert.ok(factor < 1)
  assert.ok(hueco > 12)
})

test('si entran, crecen con la letra del celular', () => {
  assert.equal(achicarEtiquetas(barra(600, 1.5), 600, LETRA * 1.5), 1)
  const grande = achicarEtiquetas(barra(412, 1.3), 412, LETRA * 1.3) * 1.3
  assert.ok(grande > 1 && grande < 1.3)
})

test('un nombre largo en la punta no se sale de la pantalla', () => {
  const factor = achicarEtiquetas([{ centro: 30, ancho: 90 }, { centro: 200, ancho: 20 }], 400, LETRA)
  assert.ok(Math.abs(factor - 60 / 90) < 0.001)
})

test('si todavía no se puede medir no cambia nada', () => {
  assert.equal(achicarEtiquetas(barra(360), 0, LETRA), 1)
  assert.equal(achicarEtiquetas([{ centro: 0, ancho: 0 }], 360, LETRA), 1)
  assert.equal(achicarEtiquetas([], 360, LETRA), 1)
  assert.equal(achicarEtiquetas(barra(360, 2), 360, 0), 1)
})
