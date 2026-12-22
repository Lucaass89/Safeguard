import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CLAVE_RECARGA, ESPERA_RECARGA, conRecarga, esFalloDeCarga, exportado } from './cargaDiferida.js'

function almacenDePrueba({ falla = false } = {}) {
  const datos = new Map()
  return {
    datos,
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => {
      if (falla) throw new Error('lleno')
      datos.set(clave, valor)
    },
  }
}

function entornoDePrueba(opciones = {}) {
  const entorno = { almacen: almacenDePrueba(opciones), momento: 1_000_000, recargas: 0 }
  entorno.ahora = () => entorno.momento
  entorno.recargar = () => {
    entorno.recargas += 1
  }
  return entorno
}

const faltaTrozo = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module: https://ejemplo/assets/Personas-viejo.js'))

async function quedaEsperando(promesa) {
  const marca = Symbol('esperando')
  const gana = await Promise.race([promesa, new Promise((listo) => setTimeout(() => listo(marca), 20))])
  return gana === marca
}

test('reconoce cuándo no se pudo bajar un pedazo de la página', () => {
  assert.equal(esFalloDeCarga(new TypeError('Failed to fetch dynamically imported module: https://x/a.js')), true)
  assert.equal(esFalloDeCarga(new TypeError('error loading dynamically imported module: https://x/a.js')), true)
  assert.equal(esFalloDeCarga(new TypeError('Importing a module script failed.')), true)
  assert.equal(esFalloDeCarga(new Error('Unable to preload CSS for /assets/Personas.css')), true)
  assert.equal(esFalloDeCarga('Loading chunk 12 failed.'), true)
  assert.equal(esFalloDeCarga(new TypeError("Cannot read properties of undefined (reading 'map')")), false)
  assert.equal(esFalloDeCarga(new ReferenceError('x is not defined')), false)
  assert.equal(esFalloDeCarga(null), false)
})

test('si el pedazo llega, lo devuelve sin tocar nada', async () => {
  const entorno = entornoDePrueba()
  const modulo = { default: 'Pagina' }
  assert.equal(await conRecarga(() => Promise.resolve(modulo), entorno)(), modulo)
  assert.equal(entorno.recargas, 0)
  assert.equal(entorno.almacen.datos.size, 0)
})

test('si falta un pedazo viejo después de publicar, recarga una sola vez y se queda esperando', async () => {
  const entorno = entornoDePrueba()
  const cargar = conRecarga(faltaTrozo, entorno)
  assert.equal(await quedaEsperando(cargar()), true)
  assert.equal(entorno.recargas, 1)
  assert.equal(entorno.almacen.getItem(CLAVE_RECARGA), String(entorno.momento))
})

test('si vuelve a fallar enseguida no recarga de nuevo: deja el error para mostrar el aviso', async () => {
  const entorno = entornoDePrueba()
  const cargar = conRecarga(faltaTrozo, entorno)
  cargar()
  await new Promise((listo) => setTimeout(listo, 0))
  entorno.momento += ESPERA_RECARGA - 1
  await assert.rejects(cargar(), /Failed to fetch dynamically imported module/)
  assert.equal(entorno.recargas, 1)
  entorno.momento += 2
  assert.equal(await quedaEsperando(cargar()), true)
  assert.equal(entorno.recargas, 2)
})

test('un error del código no se arregla recargando, así que pasa de largo', async () => {
  const entorno = entornoDePrueba()
  const roto = () => Promise.reject(new ReferenceError('x is not defined'))
  await assert.rejects(conRecarga(roto, entorno)(), ReferenceError)
  assert.equal(entorno.recargas, 0)
})

test('sin dónde anotar la recarga no recarga, para no entrar en un bucle', async () => {
  const sinAlmacen = entornoDePrueba()
  sinAlmacen.almacen = null
  await assert.rejects(conRecarga(faltaTrozo, sinAlmacen)(), TypeError)
  assert.equal(sinAlmacen.recargas, 0)
  const lleno = entornoDePrueba({ falla: true })
  await assert.rejects(conRecarga(faltaTrozo, lleno)(), TypeError)
  assert.equal(lleno.recargas, 0)
})

test('toma una página que el archivo exporta con nombre', async () => {
  const modulo = { default: 'Panel', PanelHistorial: 'Historial' }
  assert.deepEqual(await exportado(() => Promise.resolve(modulo), 'PanelHistorial')(), { default: 'Historial' })
})
