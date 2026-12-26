import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { claveDelHistorial, queHacerAlLlegar } from './llegada.js'

const pagina = (pathname, { search = '', hash = '' } = {}) => ({ pathname, search, hash })

describe('dónde queda la pantalla al llegar', () => {
  test('una página nueva empieza arriba de todo', () => {
    assert.equal(queHacerAlLlegar({ actual: pagina('/perfil'), alVolver: false }), 'arriba')
    assert.equal(queHacerAlLlegar({ previa: pagina('/safelink'), actual: pagina('/perfil'), alVolver: false }), 'arriba')
  })

  test('un enlace a una parte de la página va a esa parte, también la segunda vez', () => {
    const precios = pagina('/empresas', { hash: '#precios' })
    assert.equal(queHacerAlLlegar({ actual: precios, alVolver: false, hayAncla: true }), 'ancla')
    assert.equal(queHacerAlLlegar({ previa: precios, actual: precios, alVolver: false, hayAncla: true }), 'ancla')
    assert.equal(queHacerAlLlegar({ actual: precios, alVolver: false, hayAncla: false }), 'arriba')
  })

  test('tocar el enlace de la página en la que ya estás la lleva arriba', () => {
    assert.equal(queHacerAlLlegar({ previa: pagina('/'), actual: pagina('/'), alVolver: false }), 'arriba')
  })

  test('si solo cambian los parámetros no se mueve', () => {
    const previa = pagina('/safelink', { search: '?compartido=hola' })
    assert.equal(queHacerAlLlegar({ previa, actual: pagina('/safelink'), alVolver: false }), 'nada')
  })

  test('al volver recupera el lugar y, si no lo sabe, deja que lo haga el navegador', () => {
    assert.equal(queHacerAlLlegar({ actual: pagina('/personas'), alVolver: true, guardado: 900 }), 'lugar')
    assert.equal(queHacerAlLlegar({ actual: pagina('/personas'), alVolver: true, guardado: 0 }), 'lugar')
    assert.equal(queHacerAlLlegar({ actual: pagina('/personas'), alVolver: true }), 'nada')
    assert.equal(queHacerAlLlegar({ actual: pagina('/personas', { hash: '#instalar' }), alVolver: true, hayAncla: true }), 'ancla')
  })

  test('si el navegador ya fue a una parte de la página, no la vuelve a mover', () => {
    const previa = pagina('/terminos')
    const actual = pagina('/terminos', { hash: '#pagos' })
    assert.equal(queHacerAlLlegar({ previa, actual, alVolver: true, sinEstado: true, guardado: 0, hayAncla: true }), 'nada')
    assert.equal(queHacerAlLlegar({ previa: pagina('/privacidad'), actual, alVolver: true, sinEstado: true, guardado: 1800, hayAncla: true }), 'lugar')
  })

  test('sabe en qué lugar del historial está el navegador', () => {
    assert.equal(claveDelHistorial({ state: { key: 'abc' } }), 'abc')
    assert.equal(claveDelHistorial({ state: null }), 'default')
    assert.equal(claveDelHistorial(undefined), 'default')
  })
})
