import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  avisoFamilia,
  EJEMPLO_CELULAR,
  RESULTADOS_BUSCADOR,
  resultadoDelEjemplo,
  resultadosConCirculo,
  rutaVisible,
} from './dibujosPersonas.js'
import { indiceDeAmenazas, marcaDeResultado } from './extension.js'

test('el celular del hero muestra lo que el detector dice de verdad', () => {
  const resultado = resultadoDelEjemplo()
  assert.equal(resultado.nivel, 'rojo')
  assert.equal(resultado.dominio, new URL(EJEMPLO_CELULAR).hostname)
  assert.equal(resultado.motivos.length, 2)
  assert.match(resultado.motivos[0], /Banco Nación/)
})

test('resultadoDelEjemplo devuelve gris si no hay nada que revisar', () => {
  assert.deepEqual(resultadoDelEjemplo('', 2), { nivel: 'gris', dominio: '', motivos: [] })
})

test('cada círculo del buscador dibujado sale de la misma cuenta que hace la extensión', () => {
  const indice = indiceDeAmenazas([])
  const dibujados = resultadosConCirculo()
  assert.equal(dibujados.length, RESULTADOS_BUSCADOR.length)
  for (const resultado of dibujados) {
    const marca = marcaDeResultado(resultado.url, indice)
    assert.equal(resultado.nivel, marca.nivel, resultado.url)
    assert.equal(resultado.texto, marca.texto, resultado.url)
    assert.equal(resultado.nivel, resultado.esperado, resultado.url)
    assert.match(resultado.texto, /^SafeLink · /)
  }
  const colores = new Set(dibujados.map((resultado) => resultado.nivel))
  assert.ok(colores.has('rojo') && colores.has('amarillo') && colores.has('verde'))
})

test('rutaVisible arma la dirección como la muestra un buscador', () => {
  assert.equal(rutaVisible('https://www.mercadolibre.com.ar/ofertas'), 'www.mercadolibre.com.ar › ofertas')
  assert.equal(rutaVisible('https://ejemplo.com/'), 'ejemplo.com')
  assert.equal(rutaVisible('no es una dirección'), 'no es una dirección')
})

test('el aviso dibujado dice lo mismo que manda familia-avisar', () => {
  const aviso = avisoFamilia('Jorge Pérez', 'bna-acceso.com')
  assert.equal(aviso.titulo, 'Ojo: Jorge revisó algo peligroso')
  assert.equal(
    aviso.texto,
    'SafeLink lo marcó en rojo (bna-acceso.com). Puede que le haya llegado un engaño: llamalo para ver si está bien.',
  )
  assert.equal(avisoFamilia('', '').titulo, 'Ojo: Tu familiar revisó algo peligroso')
  const funcion = readFileSync(new URL('../../../supabase/functions/familia-avisar/index.ts', import.meta.url), 'utf8')
  assert.ok(funcion.includes('titulo: `Ojo: ${primero} revisó algo peligroso`'))
  assert.ok(funcion.includes('Puede que le haya llegado un engaño: llamalo para ver si está bien.'))
})
