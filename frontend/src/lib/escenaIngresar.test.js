import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { analizar } from './analisis.js'
import { ESTADO_DEL_COLOR, HISTORIAL_INGRESAR, historialDeEjemplo } from './escenaIngresar.js'

test('el historial dibujado en Ingresar muestra el color que da el detector', () => {
  const historial = historialDeEjemplo()
  assert.equal(historial.length, HISTORIAL_INGRESAR.length)
  assert.deepEqual(
    historial.map((item) => item.color),
    ['rojo', 'amarillo', 'verde'],
  )
  for (const item of historial) {
    const analisis = analizar(item.url)
    assert.equal(item.color, analisis.nivel, item.url)
    assert.equal(item.dominio, analisis.dominio, item.url)
    assert.equal(item.estado, ESTADO_DEL_COLOR[item.color], item.url)
  }
})

test('cada color usa el mismo estado que guarda el historial de verdad', () => {
  const historial = readFileSync(new URL('./useAnalisisPropios.js', import.meta.url), 'utf8')
  const chip = readFileSync(new URL('../components/ChipEstado.jsx', import.meta.url), 'utf8')
  for (const [color, estado] of Object.entries(ESTADO_DEL_COLOR)) {
    assert.ok(historial.includes(`${color}: '${estado}'`), color)
    assert.ok(chip.includes(`${estado}: {`), estado)
  }
})

test('lo que no se puede revisar queda en gris', () => {
  const [item] = historialDeEjemplo([{ url: '', entrada: 'web', cuando: 'Recién' }])
  assert.equal(item.color, 'gris')
  assert.equal(item.estado, 'sin_verificar')
  assert.equal(item.dominio, '')
})
