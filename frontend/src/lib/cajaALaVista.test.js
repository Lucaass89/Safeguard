import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { escucharCaja, estaEnPantalla, hayCajaALaVista, vigilarCaja } from './cajaALaVista.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')

function observadorDePrueba() {
  const creados = []
  class Observador {
    constructor(fn) {
      this.fn = fn
      this.activo = true
      creados.push(this)
    }
    observe(caja) {
      this.caja = caja
    }
    disconnect() {
      this.activo = false
    }
    mover(seVe) {
      this.fn([{ isIntersecting: !seVe }, { isIntersecting: seVe }])
    }
  }
  return { Observador, creados }
}

const cajaEn = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) })

describe('caja a la vista', () => {
  it('cuenta como a la vista si asoma aunque sea una parte', () => {
    assert.equal(estaEnPantalla({ top: 442, bottom: 709 }, 660), true)
    assert.equal(estaEnPantalla({ top: -200, bottom: 40 }, 660), true)
    assert.equal(estaEnPantalla({ top: 660, bottom: 900 }, 660), false)
    assert.equal(estaEnPantalla({ top: -300, bottom: 0 }, 660), false)
  })

  it('lo sabe apenas se dibuja y avisa solo cuando cambia', () => {
    const { Observador, creados } = observadorDePrueba()
    const avisos = []
    const dejar = escucharCaja(() => avisos.push(hayCajaALaVista()))
    const soltar = vigilarCaja(cajaEn(442, 709), { alto: 660, Observador })
    assert.equal(hayCajaALaVista(), true)
    creados[0].mover(true)
    creados[0].mover(false)
    creados[0].mover(false)
    creados[0].mover(true)
    assert.deepEqual(avisos, [true, false, true])
    soltar()
    assert.equal(creados[0].activo, false)
    assert.deepEqual(avisos, [true, false, true, false])
    dejar()
    vigilarCaja(cajaEn(0, 100), { alto: 660, Observador })()
    assert.equal(avisos.length, 4)
  })

  it('al pasar de una página a otra no se pierde la caja nueva', () => {
    const { Observador } = observadorDePrueba()
    const soltarVieja = vigilarCaja(cajaEn(400, 600), { alto: 660, Observador })
    const soltarNueva = vigilarCaja(cajaEn(200, 400), { alto: 660, Observador })
    soltarVieja()
    assert.equal(hayCajaALaVista(), true)
    soltarNueva()
    assert.equal(hayCajaALaVista(), false)
  })

  it('sin caja o en un navegador que no puede mirar, el cartel sigue como siempre', () => {
    vigilarCaja(null)()
    vigilarCaja(cajaEn(400, 600), { alto: 660, Observador: undefined })()
    assert.equal(hayCajaALaVista(), false)
  })

  it('el cartel de instalar espera mientras la caja se ve', () => {
    const cartel = leer('../components/InstalarApp.jsx')
    const estilos = leer('../components/InstalarApp.css')
    assert.match(cartel, /useLayoutEffect\(\(\) => \{\s*const mirar = \(\) => setEspera\(hayCajaALaVista\(\)\)\s*mirar\(\)\s*return escucharCaja\(mirar\)/)
    assert.equal(cartel.match(/className=\{clase\}/g)?.length, 2)
    assert.match(cartel, /'instalar-app instalar-app-espera'/)
    assert.match(estilos, /\.instalar-app-espera \{[^}]*visibility: hidden/)
    assert.match(leer('../components/CajaRevisar.jsx'), /vigilarCaja\(caja\.current\)/)
    assert.match(leer('../App.jsx'), /<InstalarApp \/>\s*<\/Suspense>/)
  })
})
